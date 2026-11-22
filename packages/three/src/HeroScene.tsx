"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  DataTexture,
  LinearFilter,
  RedFormat,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
} from "three";
import { fragmentShader, vertexShader } from "./shaders";
import { setWaker, touch, type HeroSignals } from "./signals";

type ViewBox = readonly [number, number, number, number];

export type HeroSceneProps = {
  signals: HeroSignals;
  /** Wordmark outline in font units, y-up. */
  pathD: string;
  viewBox: ViewBox;
  /** False while the hero is off screen or the tab is hidden. */
  running: boolean;
  /** Called once, after the first frames have been drawn. */
  onReady: () => void;
  /** Called if the context is lost or the device cannot hold the frame budget. */
  onFail: () => void;
};

const MASK_MAX_WIDTH = 2048;
const PROFILE_SAMPLES = 512;
/** A resize rebuilds the mask once the size has stopped changing for this long. */
const REBUILD_DEBOUNCE_MS = 150;

/** Draws the wordmark white-on-black, and measures how much letter sits above each column. */
function buildTextures(pathD: string, viewBox: ViewBox, cssWidth: number, dpr: number) {
  const [vx, vy, vw, vh] = viewBox;
  const width = Math.max(64, Math.min(MASK_MAX_WIDTH, Math.round(cssWidth * dpr)));
  const height = Math.max(16, Math.round((width * vh) / vw));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, width, height);
  const sx = width / vw;
  const sy = height / vh;
  ctx.setTransform(sx, 0, 0, -sy, -vx * sx, -vy * sy);
  ctx.fillStyle = "#fff";
  ctx.fill(new Path2D(pathD));

  const mask = new CanvasTexture(canvas);
  mask.minFilter = LinearFilter;
  mask.magFilter = LinearFilter;
  mask.generateMipmaps = false;

  // Column profile from the lower part of the letters: that is where the light leaves them.
  const small = document.createElement("canvas");
  small.width = PROFILE_SAMPLES;
  small.height = 48;
  const sctx = small.getContext("2d", { willReadFrequently: true });
  if (!sctx) return null;
  sctx.drawImage(canvas, 0, 0, small.width, small.height);
  const pixels = sctx.getImageData(0, Math.floor(small.height * 0.62), small.width, Math.floor(small.height * 0.36));
  const raw = new Float32Array(PROFILE_SAMPLES);
  let max = 0;
  for (let x = 0; x < PROFILE_SAMPLES; x++) {
    let sum = 0;
    for (let y = 0; y < pixels.height; y++) sum += pixels.data[(y * pixels.width + x) * 4] ?? 0;
    raw[x] = sum;
    if (sum > max) max = sum;
  }
  const data = new Uint8Array(PROFILE_SAMPLES);
  const weights = [1, 2, 3, 2, 1];
  for (let x = 0; x < PROFILE_SAMPLES; x++) {
    let acc = 0;
    for (let i = -2; i <= 2; i++) {
      const at = Math.min(PROFILE_SAMPLES - 1, Math.max(0, x + i));
      acc += (raw[at] ?? 0) * (weights[i + 2] ?? 0);
    }
    data[x] = Math.round((acc / 9 / (max || 1)) * 255);
  }
  const profile = new DataTexture(data, PROFILE_SAMPLES, 1, RedFormat, UnsignedByteType);
  profile.minFilter = LinearFilter;
  profile.magFilter = LinearFilter;
  profile.needsUpdate = true;

  return { mask, profile };
}

function Wall({ signals, pathD, viewBox, onReady, onFail }: Omit<HeroSceneProps, "running">) {
  const material = useRef<ShaderMaterial>(null);
  const gl = useThree((state) => state.gl);
  const setDpr = useThree((state) => state.setDpr);
  const invalidate = useThree((state) => state.invalidate);

  // Initial values only. R3F hands the material its own copy, so the frame loop always
  // reads and writes through the material ref, never through this object.
  const uniforms = useMemo(
    () => ({
      uRes: { value: new Vector2(1, 1) },
      uDpr: { value: 1 },
      uRect: { value: new Vector4(0, 0, 1, 1) },
      uMask: { value: null as CanvasTexture | null },
      uProf: { value: null as DataTexture | null },
      uStrength: { value: 1 },
      uPeriod: { value: 3.5 },
      uPointer: { value: new Vector2(0, 0) },
      uPresence: { value: 0 },
      uTint: { value: new Vector3(0.957, 0.957, 0.945) },
      uTintAmt: { value: 0 },
      uCardsY: { value: 0 },
      uShaftGain: { value: 0.13 },
    }),
    [],
  );

  // Frame-loop state. Lives in a ref: nothing here should re-render React.
  const local = useRef({
    seenVersion: -1,
    changedAt: 0,
    builtFor: -1,
    builtWidth: 0,
    frames: 0,
    ready: false,
    drawing: false,
    samples: [] as number[],
    monitorStart: 0,
    monitorDone: false,
    failed: false,
  });

  // The two textures live exactly as long as the WebGL context: R3F disposes the renderer
  // on unmount, which frees them, so there is nothing to release by hand here.
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      onFail();
    };
    canvas.addEventListener("webglcontextlost", lost);
    // The loop only draws on demand. Anything that changes the picture calls touch().
    setWaker(signals, () => invalidate());
    touch(signals);
    return () => {
      canvas.removeEventListener("webglcontextlost", lost);
      setWaker(signals, null);
    };
  }, [gl, invalidate, onFail, signals]);

  useFrame((state, delta) => {
    const s = local.current;
    const u = material.current?.uniforms as typeof uniforms | undefined;
    if (!u || s.failed) return;
    // The loop draws on demand, so the first frame after a rest carries the whole rest as its
    // delta. Treat it as one ordinary frame, or the fades would jump most of the way at once.
    const dt = s.drawing ? Math.min(delta, 0.1) : 1 / 60;
    const dpr = state.viewport.dpr;

    // Rebuild the mask when the wordmark changes size, once the size has stopped changing.
    // Until then the old mask simply stretches to the new box.
    const now = performance.now();
    if (s.seenVersion !== signals.layoutVersion) {
      s.seenVersion = signals.layoutVersion;
      s.changedAt = now;
    }
    const due = s.builtWidth === 0 || now - s.changedAt > REBUILD_DEBOUNCE_MS;
    if (signals.rectW > 0 && due && s.builtFor !== signals.layoutVersion) {
      const targetWidth = Math.round(signals.rectW * dpr);
      if (Math.abs(targetWidth - s.builtWidth) > 1) {
        const textures = buildTextures(pathD, viewBox, signals.rectW, dpr);
        if (!textures) {
          s.failed = true;
          onFail();
          return;
        }
        u.uMask.value?.dispose();
        u.uProf.value?.dispose();
        u.uMask.value = textures.mask;
        u.uProf.value = textures.profile;
        s.builtWidth = targetWidth;
      }
      s.builtFor = signals.layoutVersion;
    }

    u.uRes.value.set(state.size.width * dpr, state.size.height * dpr);
    u.uDpr.value = dpr;
    u.uRect.value.set(signals.rectX, signals.rectY, signals.rectW, signals.rectH);
    u.uStrength.value = signals.strength;
    u.uTint.value.set(signals.tintR, signals.tintG, signals.tintB);
    u.uTintAmt.value = signals.tintAmt;
    u.uCardsY.value = signals.cardsY;
    // On narrow screens the gap under the name is tall and empty: more light falls through it.
    u.uShaftGain.value = signals.rectW < 960 ? 0.2 : 0.13;

    // The one interaction: near the pointer, the bars of light brighten and thicken.
    // The position is smoothed, and the effect fades in and out with the pointer's presence.
    const present = signals.hasPointer && signals.pointerActive ? 1 : 0;
    // While the effect is absent the position is not smoothed: it fades in where the pointer
    // is now, not sweeping across the name from where it last was.
    if (u.uPresence.value < 0.003) u.uPointer.value.set(signals.pointerX, signals.pointerY);
    const follow = 1 - Math.exp(-6 * dt);
    const fade = 1 - Math.exp(-dt / 0.1);
    u.uPointer.value.x += (signals.pointerX - u.uPointer.value.x) * follow;
    u.uPointer.value.y += (signals.pointerY - u.uPointer.value.y) * follow;
    u.uPresence.value += (present - u.uPresence.value) * fade;

    // Keep drawing only while something is still moving. When the pointer stops, so does this.
    const travelling =
      Math.abs(signals.pointerX - u.uPointer.value.x) + Math.abs(signals.pointerY - u.uPointer.value.y) > 0.25;
    const fading = Math.abs(present - u.uPresence.value) > 0.003;
    const visible = u.uPresence.value > 0.003;
    const pending = s.builtFor !== signals.layoutVersion;
    s.drawing = (visible && travelling) || fading || pending || !s.monitorDone;
    if (s.drawing) state.invalidate();

    s.frames += 1;
    if (!s.ready && s.frames >= 3 && u.uMask.value) {
      s.ready = true;
      s.monitorStart = state.clock.elapsedTime;
      onReady();
    }

    // Frame monitor: two seconds of real frame times, judged by the median, so a steady
    // 30 fps (Low Power Mode) passes and a struggling device does not.
    if (s.ready && !s.monitorDone) {
      s.samples.push(delta * 1000);
      if (state.clock.elapsedTime - s.monitorStart > 2) {
        const sorted = s.samples.slice().sort((a, b) => a - b);
        const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
        if (median > 40) {
          if (dpr > 1) {
            setDpr(1);
            s.samples = [];
            s.monitorStart = state.clock.elapsedTime;
          } else {
            s.failed = true;
            s.monitorDone = true;
            onFail();
          }
        } else {
          s.monitorDone = true;
        }
      }
    }
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}

export function HeroScene({ running, ...rest }: HeroSceneProps) {
  return (
    <Canvas
      flat
      linear
      orthographic
      frameloop={running ? "demand" : "never"}
      dpr={[1, 2]}
      gl={{ antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0 }}
      aria-hidden="true"
    >
      <Wall {...rest} />
    </Canvas>
  );
}
