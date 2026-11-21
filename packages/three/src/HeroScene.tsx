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
import type { HeroSignals } from "./signals";

type ViewBox = readonly [number, number, number, number];

export type HeroSceneProps = {
  signals: HeroSignals;
  /** Wordmark outline in font units, y-up. */
  pathD: string;
  viewBox: ViewBox;
  /** 1: light (phones). 2: full (fine pointer). */
  tier: 1 | 2;
  /** False while the hero is off screen or the tab is hidden. */
  running: boolean;
  /** Called once, after the first frames have been drawn. */
  onReady: () => void;
  /** Called if the context is lost or the device cannot hold the frame budget. */
  onFail: () => void;
};

const MASK_MAX_WIDTH = 2048;
const PROFILE_SAMPLES = 512;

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

function Wall({ signals, pathD, viewBox, tier, onReady, onFail }: Omit<HeroSceneProps, "running">) {
  const material = useRef<ShaderMaterial>(null);
  const gl = useThree((state) => state.gl);
  const setDpr = useThree((state) => state.setDpr);

  // Initial values only. R3F hands the material its own copy, so the frame loop always
  // reads and writes through the material ref, never through this object.
  const uniforms = useMemo(
    () => ({
      uRes: { value: new Vector2(1, 1) },
      uDpr: { value: 1 },
      uRect: { value: new Vector4(0, 0, 1, 1) },
      uMask: { value: null as CanvasTexture | null },
      uProf: { value: null as DataTexture | null },
      uTime: { value: 0 },
      uShimmer: { value: 0 },
      uStrength: { value: 1 },
      uPeriod: { value: tier === 2 ? 3.5 : 4 },
      uLamp: { value: new Vector2(0, 0) },
      uDepth: { value: new Vector2(0, 0) },
      uTint: { value: new Vector3(0.957, 0.957, 0.945) },
      uTintAmt: { value: 0 },
      uGel: { value: new Vector3(0, 0, 0) },
      uGelX: { value: new Vector3(0, 0, 0) },
      uGelW: { value: 1 },
      uCardsY: { value: 0 },
    }),
    [tier],
  );

  // Frame-loop state. Lives in a ref: nothing here should re-render React.
  const local = useRef({
    builtFor: -1,
    builtWidth: 0,
    frames: 0,
    ready: false,
    lampSet: false,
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
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [gl, onFail]);

  useFrame((state, delta) => {
    const s = local.current;
    const u = material.current?.uniforms as typeof uniforms | undefined;
    if (!u || s.failed) return;
    const dt = Math.min(delta, 0.1);
    const dpr = state.viewport.dpr;

    // Rebuild the mask when the wordmark changes size.
    if (signals.rectW > 0 && (s.builtFor !== signals.layoutVersion || s.builtWidth === 0)) {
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
    u.uTime.value += dt;
    u.uShimmer.value = Math.min(1, u.uShimmer.value + dt / 0.8);
    u.uStrength.value = signals.strength;
    u.uTint.value.set(signals.tintR, signals.tintG, signals.tintB);
    u.uTintAmt.value = signals.tintAmt;
    u.uGel.value.set(signals.gel0, signals.gel1, signals.gel2);
    u.uGelX.value.set(signals.gelX0, signals.gelX1, signals.gelX2);
    u.uGelW.value = signals.gelW;
    u.uCardsY.value = signals.cardsY;

    // The lamp rests behind the middle of the name and follows the pointer slightly.
    const restX = signals.rectX + signals.rectW * 0.5;
    const restY = signals.rectY + signals.rectH * 0.6;
    const follow = tier === 2 && signals.hasPointer;
    const targetX = follow ? restX + (signals.pointerX - restX) * 0.35 : restX;
    const targetY = follow ? restY + (signals.pointerY - restY) * 0.35 : restY;
    if (!s.lampSet) {
      u.uLamp.value.set(targetX, targetY);
      u.uDepth.value.set(targetX, targetY - 200);
      s.lampSet = true;
    }
    const kLamp = 1 - Math.exp(-4 * dt);
    const kDepth = 1 - Math.exp(-2.5 * dt);
    u.uLamp.value.x += (targetX - u.uLamp.value.x) * kLamp;
    u.uLamp.value.y += (targetY - u.uLamp.value.y) * kLamp;
    // Depth follows the real pointer, not the damped lamp, so edges respond across the whole name.
    const depthX = follow ? signals.pointerX : restX;
    const depthY = follow ? signals.pointerY : restY - 200;
    u.uDepth.value.x += (depthX - u.uDepth.value.x) * kDepth;
    u.uDepth.value.y += (depthY - u.uDepth.value.y) * kDepth;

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

export function HeroScene({ running, tier, ...rest }: HeroSceneProps) {
  return (
    <Canvas
      flat
      linear
      orthographic
      frameloop={running ? "always" : "never"}
      dpr={tier === 2 ? [1, 1.5] : 1}
      gl={{ antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0 }}
      aria-hidden="true"
    >
      <Wall tier={tier} {...rest} />
    </Canvas>
  );
}
