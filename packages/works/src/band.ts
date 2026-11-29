/*
  A works band. The scene paints with Canvas 2D: a colour pass (tone as grey, the arm's accent as
  red-shifted grey) on a transparent canvas, whose alpha is the coverage, and, only for scenes that
  vary it, a line-weight pass. A pack shader turns them into @mourad/render's mask (r tone, g line
  weight, b accent share, a coverage), and the real LinesPass ("ground" variant, weight mode)
  engraves it, exactly as the hero does. A "crisp" pass draws hairlines, dashed outlines and the
  0/1 glyphs onto an overlay canvas, so they stay sharp. A scene may also hand the pack shader a
  backdrop: a plane of thousands of cells, drawn as a texture under the 2D passes (Robotics' wall).

  Scene space: 240 units tall, x = 0 at the band's centre. Fit height, crop width: any band width
  just shows more or less of each side.

  Ported from the v7 prototype (scripts/mockups/the-works/v7/band2d.js), which drew three full
  passes (colour, coverage, weight) every frame. Changes, measured against it by
  scripts/works/parity.mjs: colours come from the page's tokens; coverage rides in the colour
  pass's alpha (exact); the weight pass, which no v7 scene varies, is drawn once (exact); the
  source canvases are resized only when the band changes size; runs of draws that do not change
  are baked into cached layers (within 2/255); the backdrop; and the entrance (the light falling
  into the band, 09-the-works.md section 6) is drawn here, around the scene.
*/
import { fullScreenTriangle, LinesPass, MaskTarget, program, programsReady, type Program } from "@mourad/render";
import type { V2 } from "./camera";

export const BAND_H = 240;

export type RGB = [number, number, number];

/** The band's colours and bar period, read from the page's tokens at runtime. */
export type WorksPalette = {
  /** Lamp Paper (--paper), 0–1. */
  paper: RGB;
  /** The card's ground (--bg-1), 0–1. */
  bg: RGB;
  /** The arm's accent, 0–1. */
  accent: RGB;
  /** The bar period in CSS px (--bar-period). */
  period: number;
  /** The mono family (--mono), for the 0/1 glyphs. */
  mono: string;
};

export type Stop = readonly [offset: number, tone: number, alpha?: number];
export type Paint =
  | number
  | { tone: number; acc?: number }
  | { grad: readonly [number, number, number, number]; stops: readonly Stop[]; acc?: number }
  | { radial: readonly [number, number, number]; stops: readonly Stop[]; acc?: number };
export type Build = (ctx: CanvasRenderingContext2D) => unknown;
export type Mode = "col" | "wt" | "crisp";

export type SceneSize = { W: number; H: number };

/**
 * A plane drawn under the scene's 2D passes, in the pack shader: its tones (RGBA8, grey with
 * alpha as coverage), and the homography (column-major 3 × 3) from scene space (x from the band's
 * centre, y down) to its texture's 0–1 coordinates. For surfaces with thousands of cells.
 */
export type Backdrop = { pixels: Uint8Array; w: number; h: number; H: Float32Array };
export type WorksScene = {
  /** Loop length in seconds. */
  loop: number;
  /** The key beat: the still, the reduced-motion frame and where Stop motion settles. */
  key: number;
  draw(g: Painter, t: number, size: SceneSize): void;
  /** The scene's backdrop at t, if it has one. */
  backdrop?(t: number, size: SceneSize): Backdrop | null;
  /** True if the scene draws with Painter.withWeight. Otherwise the weight pass is skipped: every line is the normal weight. */
  weighted?: boolean;
};

/** The entrance, as the band draws it: columns of light falling, and the scene revealed sideways from them. */
export type Entrance = {
  /** Columns in scene units: [x0, x1] of each column's core. */
  columns: readonly V2[];
  /** How far the columns' front has fallen, in scene units from the band's top. */
  front: number;
  /** The columns' opacity (they fade once the scene is in). */
  light: number;
  /** How far the scene is revealed sideways from each column, in scene units. */
  reveal: number;
};

// The pack: the passes into the mask (colour with coverage as its alpha, and weight). Under them, optionally, a backdrop: a plane whose
// tones are a small texture mapped by a homography from band (scene) space, sampled
// nearest-neighbour, composited source-over beneath the 2D passes exactly as if it had been drawn
// first (the colour pass is premultiplied over black, the coverage pass is its alpha).
const FS_PACK = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uCol, uWt, uBack;
uniform int uHasBack; uniform mat3 uBackH; uniform vec2 uScene; uniform vec2 uBackSize;
uniform int uRevN; uniform vec2 uRev[16]; uniform float uPx;
void main(){ vec4 cc=texture(uCol,uv); vec3 c=cc.rgb; float a=cc.a; float w=texture(uWt,uv).r;
  if(uHasBack==1){
    float sx=uv.x*uScene.x-uScene.x*0.5; bool shown=uRevN<0;
    for(int i=0;i<16;i++){ if(i>=uRevN) break; if(sx>=uRev[i].x&&sx<=uRev[i].y) shown=true; }
    // 4 × 4 samples across the pixel: a cell smaller than a pixel still counts for its area, as an anti-aliased fill would
    vec4 b=vec4(0.);
    if(shown) for(int j=0;j<4;j++) for(int i=0;i<4;i++){
      vec2 o=(vec2(float(i),float(j))+0.5)/4.-0.5;
      vec3 q=uBackH*vec3(sx+o.x*uPx,(1.-uv.y)*uScene.y+o.y*uPx,1.);
      vec2 t=q.xy/q.z;
      if(q.z>0.&&t.x>=0.&&t.x<1.&&t.y>=0.&&t.y<1.){ vec4 s=texelFetch(uBack,ivec2(t*uBackSize),0); b+=vec4(s.rgb*s.a,s.a); }
    }
    b/=16.;
    c+=b.rgb*(1.-a); a+=b.a*(1.-a);
  }
  if(a<0.002){ o=vec4(0.); return; }
  float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b));
  float tone=clamp(mx/a,0.,1.), sat=mx>0.004?clamp((mx-mn)/mx,0.,1.):0.;
  o=vec4(tone, w>0.002?clamp(w/a,0.,1.):0.5, sat, a); }`;
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=p*0.5+0.5; gl_Position=vec4(p,0.,1.); }`;

type Layer = { canvas: HTMLCanvasElement | OffscreenCanvas; key: string };

/** The painter a scene draws with. Each call fills in the pass it is drawing; tone 0–1, acc 0–1 (accent share). */
export class Painter {
  alpha = 1;
  weight = 0.5;
  /** Studio's breathing, set by the scene for its figure. */
  breath = 0;
  private inCrisp = false;
  private occluding = false;
  constructor(
    public ctx: CanvasRenderingContext2D,
    readonly mode: Mode,
    private pal: WorksPalette,
    private layers: Map<string, Layer> | null = null,
  ) {}

  /** The mono family for glyphs. */
  get mono(): string {
    return this.pal.mono;
  }

  /** Colour of a tone in the colour pass: grey for ink, red-shifted for the accent. */
  css(tone: number, acc = 0, a = 1): string {
    const v = Math.round(Math.max(0, Math.min(1, tone)) * 255);
    const lo = Math.round(v * (1 - acc));
    return a >= 1 ? `rgb(${v},${lo},${lo})` : `rgba(${v},${lo},${lo},${a})`;
  }

  style(paint: Paint): string | CanvasGradient {
    if (this.mode === "crisp") return this.crispCss(paint);
    // a paint whose stops carry a third value fades its coverage too (light falling off into the dark)
    const stops = typeof paint === "object" && "stops" in paint ? paint.stops : null;
    const fades = !!stops && stops.some((st) => st.length > 2);
    if (this.mode === "wt") {
      const v = Math.round(this.weight * 255);
      if (!fades || typeof paint !== "object" || !stops) return `rgb(${v},${v},${v})`;
      const g =
        "radial" in paint
          ? this.ctx.createRadialGradient(paint.radial[0], paint.radial[1], 0, paint.radial[0], paint.radial[1], paint.radial[2])
          : "grad" in paint
            ? this.ctx.createLinearGradient(...paint.grad)
            : null;
      if (!g) return `rgb(${v},${v},${v})`;
      for (const [o, , a = 1] of stops) g.addColorStop(o, `rgba(${v},${v},${v},${a})`);
      return g;
    }
    if (typeof paint === "number") return this.css(paint);
    if ("grad" in paint) {
      const [x0, y0, x1, y1] = paint.grad;
      const g = this.ctx.createLinearGradient(x0, y0, x1, y1);
      for (const [o, tone, a = 1] of paint.stops) g.addColorStop(o, this.css(tone, paint.acc ?? 0, a));
      return g;
    }
    if ("radial" in paint) {
      const [x, y, r] = paint.radial;
      const g = this.ctx.createRadialGradient(x, y, 0, x, y, r);
      for (const [o, tone, a = 1] of paint.stops) g.addColorStop(o, this.css(tone, paint.acc ?? 0, a));
      return g;
    }
    return this.css(paint.tone, paint.acc ?? 0);
  }

  /** Real colour for the crisp layer: the tone between ground and paper, or toward the accent. */
  crispCss(paint: Paint): string {
    const tone = typeof paint === "number" ? paint : "tone" in paint ? paint.tone : 1;
    const acc = typeof paint === "number" ? 0 : (paint.acc ?? 0);
    const P = this.pal.paper, B = this.pal.bg, A = this.pal.accent;
    const c = ([0, 1, 2] as const).map((i) => {
      const p = P[i] * 255, b = B[i] * 255, a = A[i] * 255;
      return Math.round(b + (p * (1 - acc) + a * acc - b) * tone);
    });
    return `rgb(${c.join(",")})`;
  }

  /** Draws f only on the crisp layer (thin outlines the engraving would lose); f paints with this painter. */
  crisp(f: () => void): void {
    if (this.mode !== "crisp") return;
    this.inCrisp = true;
    f();
    this.inCrisp = false;
  }

  /** Draws f only in the engraved passes. */
  engraved(f: () => void): void {
    if (this.mode === "crisp") return;
    f();
  }

  /** Fills a path built by `build(ctx)` (beginPath is done for you). */
  fill(build: Build, paint: Paint, alpha = 1): void {
    const c = this.ctx;
    if (this.mode === "crisp" && this.occluding && !this.inCrisp) {
      // an occluder: cut the crisp line-work beneath it, so what is in front really hides it
      c.save();
      c.globalCompositeOperation = "destination-out";
      c.globalAlpha = Math.min(1, alpha * this.alpha);
      c.beginPath();
      build(c);
      c.fillStyle = "#000";
      c.fill();
      c.restore();
      return;
    }
    if (this.mode === "crisp" && !this.inCrisp) return;
    if (alpha * this.alpha <= 0.001) return;
    c.save();
    c.globalAlpha = alpha * this.alpha;
    c.beginPath();
    build(c);
    c.fillStyle = this.style(paint);
    c.fill();
    c.restore();
  }

  /** Strokes a path (width in scene units). */
  stroke(build: Build, paint: Paint, width: number, alpha = 1, dash: number[] | null = null): void {
    const c = this.ctx;
    if (this.mode === "crisp" && !this.inCrisp) return;
    if (alpha * this.alpha <= 0.001) return;
    c.save();
    c.globalAlpha = alpha * this.alpha;
    c.beginPath();
    build(c);
    c.lineWidth = width;
    c.lineCap = "round";
    c.lineJoin = "round";
    if (dash) c.setLineDash(dash);
    c.strokeStyle = this.style(paint);
    c.stroke();
    c.restore();
  }

  rrect(x: number, y: number, w: number, h: number, r: number, paint: Paint, alpha = 1): void {
    this.fill((c) => c.roundRect(x, y, w, h, r), paint, alpha);
  }

  /** Runs f clipped to the path build(ctx) builds (in every pass). */
  clipTo(build: Build, f: () => void): void {
    const c = this.ctx;
    c.save();
    c.beginPath();
    build(c);
    c.clip();
    f();
    c.restore();
  }

  /** Runs f with everything it fills hiding the crisp layer beneath (for forms in front). */
  occlude(f: () => void): void {
    const o = this.occluding;
    this.occluding = true;
    f();
    this.occluding = o;
  }

  /** Runs f with a lower line weight (thinner, brighter lines) for what it paints. */
  withWeight(w: number, f: () => void): void {
    const o = this.weight;
    this.weight = w;
    f();
    this.weight = o;
  }

  /**
   * Draws f through a cached layer: f's draws are baked once into a transparent canvas the size of
   * the band, and replayed with one drawImage until `key` changes. Source-over compositing is
   * associative, so a run of plain draws baked and replayed gives the same pixels as drawing them
   * in place. Only for runs with no destination-out (occluders) and nothing that varies frame to
   * frame beyond what `key` names. The band's size and pass are part of the key already.
   */
  cached(name: string, key: string, f: () => void): void {
    const layers = this.layers;
    if (!layers) return f();
    const c = this.ctx;
    const w = c.canvas.width, h = c.canvas.height;
    const id = `${this.mode}:${name}`;
    const full = `${w}x${h}:${key}`;
    let layer = layers.get(id);
    if (!layer || layer.key !== full) {
      const canvas = layer?.canvas ?? newCanvas(w, h);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const lc = canvas.getContext("2d") as CanvasRenderingContext2D;
      lc.setTransform(1, 0, 0, 1, 0, 0);
      lc.clearRect(0, 0, w, h);
      lc.setTransform(c.getTransform());
      const keep = this.ctx;
      this.ctx = lc;
      const a = this.alpha;
      this.alpha = 1;
      f();
      this.alpha = a;
      this.ctx = keep;
      layer = { canvas, key: full };
      layers.set(id, layer);
    }
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = this.alpha;
    c.drawImage(layer.canvas as CanvasImageSource, 0, 0);
    c.restore();
  }
}

function newCanvas(w: number, h: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

export type BandOptions = {
  dpr: number;
  /** Device-pixel x the line phase is measured from: "centre" (the build; a centre-cropped still lines up) or "left" (the prototype, for parity). */
  origin?: "centre" | "left";
  /** Bake unchanging runs of draws into cached layers (default true; false for parity checks). */
  cache?: boolean;
  /** Keep the drawing buffer (captures read it back after the frame). */
  preserve?: boolean;
};

export class Band2D {
  readonly gl: WebGL2RenderingContext;
  private lines: LinesPass;
  private mask: MaskTarget;
  private pack: Program;
  private tri: WebGLVertexArrayObject;
  private src: HTMLCanvasElement[];
  private tex: WebGLTexture[];
  private layers: Map<string, Layer> | null;
  private wtFresh = false;
  private back: WebGLTexture | null = null;
  private backSize = [0, 0];
  private ramp = new Float32Array(15);
  private size = { cw: 0, ch: 0, W: 0 };
  lost = false;

  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly overlay: HTMLCanvasElement,
    public palette: WorksPalette,
    readonly opts: BandOptions,
  ) {
    const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: !!opts.preserve });
    if (!gl) throw new Error("no webgl2");
    this.gl = gl;
    canvas.addEventListener("webglcontextlost", () => (this.lost = true));
    this.lines = new LinesPass(gl, "ground");
    this.layers = opts.cache === false ? null : new Map();
    this.mask = new MaskTarget(gl);
    this.pack = program(gl, VS, FS_PACK, ["p"]);
    this.tri = fullScreenTriangle(gl, 0);
    this.src = [0, 1, 2].map(() => document.createElement("canvas"));
    this.tex = this.src.map(() => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ] as const)
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    });
    this.setPalette(palette);
  }

  ready(): Promise<void> {
    return programsReady(this.gl);
  }

  setPalette(p: WorksPalette): void {
    this.palette = p;
    for (let i = 0; i < 5; i++) this.ramp.set(p.accent, i * 3);
    this.layers?.clear();
  }

  /** Forgets every cached layer (after a token or font change). */
  invalidate(): void {
    this.layers?.clear();
  }

  /** The band as one image (engraving + crisp layer, on the card's ground), for captures and stills. */
  composite(): HTMLCanvasElement {
    const c = document.createElement("canvas");
    c.width = this.canvas.width;
    c.height = this.canvas.height;
    const x = c.getContext("2d") as CanvasRenderingContext2D;
    const [r, g, b] = this.palette.bg.map((v) => Math.round(v * 255));
    x.fillStyle = `rgb(${r},${g},${b})`;
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(this.canvas, 0, 0);
    x.drawImage(this.overlay, 0, 0);
    return c;
  }

  private resize(W: number): void {
    const { dpr } = this.opts;
    const cw = Math.round(W * dpr), ch = Math.round(BAND_H * dpr);
    if (this.size.cw === cw && this.size.ch === ch && this.size.W === W) return;
    this.size = { cw, ch, W };
    for (const cv of [this.canvas, this.overlay]) {
      cv.width = cw;
      cv.height = ch;
      cv.style.width = `${W}px`;
      cv.style.height = `${BAND_H}px`;
    }
    for (const cv of this.src) {
      cv.width = cw;
      cv.height = ch;
    }
    // the pass textures: storage allocated once per size, refilled with texSubImage2D each frame
    const gl = this.gl;
    this.tex = this.tex.map((old) => {
      gl.deleteTexture(old);
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, cw, ch);
      for (const [k, v] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ] as const)
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    });
    // an unweighted scene's weight pass is all zero: one upload, kept
    this.wtFresh = false;
    this.mask.ensure(cw, ch);
    this.layers?.clear();
  }

  /** Draws scene at time t. W in CSS px; the band is always 240 tall. */
  draw(scene: WorksScene, t: number, W: number, entrance: Entrance | null = null): void {
    if (this.lost) return;
    const { gl } = this;
    const { dpr } = this.opts;
    this.resize(W);
    const { cw, ch } = this.size;
    // An unweighted scene's weight pass is empty (zero weight reads as the normal 0.5 in the pack
    // shader, exactly what a uniform 0.5 pass gives), so it is drawn and uploaded once per size.
    const weighted = !!scene.weighted;
    // The colour pass is drawn on a transparent canvas: its premultiplied colour is the colour pass
    // over black, and its alpha is exactly what a separate coverage pass would hold (the same fills,
    // the same alphas, the same source-over). So one pass and one upload carry both.
    const passes: Array<[Mode, number]> = weighted || !this.wtFresh ? [["col", 0], ["wt", 2]] : [["col", 0]];
    passes.forEach(([mode, i]) => {
      const ctx = this.src[i]!.getContext("2d") as CanvasRenderingContext2D;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      if (mode === "col") ctx.clearRect(0, 0, cw, ch);
      else {
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, cw, ch);
      }
      if (mode === "wt" && !weighted) return;
      ctx.setTransform(dpr, 0, 0, dpr, (W / 2) * dpr, 0);
      this.paint(scene, new Painter(ctx, mode, this.palette, this.layers), t, W, entrance);
    });
    {
      const ctx = this.overlay.getContext("2d") as CanvasRenderingContext2D;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      ctx.setTransform(dpr, 0, 0, dpr, (W / 2) * dpr, 0);
      this.paint(scene, new Painter(ctx, "crisp", this.palette, this.layers), t, W, entrance);
    }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const [, i] of passes) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, this.tex[i]!);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.src[i]!);
    }
    for (const i of [0, 2]) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, this.tex[i]!);
    }
    if (!weighted) this.wtFresh = true;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    this.mask.begin();
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(this.pack.p);
    gl.uniform1i(this.pack.u.uCol ?? null, 0);
    gl.uniform1i(this.pack.u.uWt ?? null, 2);
    const bd = entrance && entrance.reveal <= 0 ? null : (scene.backdrop?.(t, { W, H: BAND_H }) ?? null);
    gl.uniform1i(this.pack.u.uHasBack ?? null, bd ? 1 : 0);
    if (bd) {
      gl.activeTexture(gl.TEXTURE3);
      if (!this.back || this.backSize[0] !== bd.w || this.backSize[1] !== bd.h) {
        if (this.back) gl.deleteTexture(this.back);
        this.back = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.back);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, bd.w, bd.h);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        this.backSize = [bd.w, bd.h];
      } else gl.bindTexture(gl.TEXTURE_2D, this.back);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, bd.w, bd.h, gl.RGBA, gl.UNSIGNED_BYTE, bd.pixels);
      gl.uniform1i(this.pack.u.uBack ?? null, 3);
      gl.uniformMatrix3fv(this.pack.u.uBackH ?? null, false, bd.H);
      gl.uniform2f(this.pack.u.uScene ?? null, W, BAND_H);
      gl.uniform2f(this.pack.u.uBackSize ?? null, bd.w, bd.h);
      gl.uniform1f(this.pack.u.uPx ?? null, 1 / dpr);
      // the entrance's reveal (Band2D.paint's clip), as x ranges in scene space
      const rev = new Float32Array(32);
      const cols = entrance ? entrance.columns.slice(0, 16) : [];
      cols.forEach(([x0, x1], i) => rev.set([x0 - (entrance?.reveal ?? 0), x1 + (entrance?.reveal ?? 0)], i * 2));
      gl.uniform1i(this.pack.u.uRevN ?? null, entrance ? cols.length : -1);
      gl.uniform2fv(this.pack.u.uRev ?? null, rev);
    }
    gl.bindVertexArray(this.tri);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    const spacing = Math.max(2, Math.round(this.palette.period * dpr));
    this.lines.draw(this.mask, this.canvas, {
      spacing,
      bloom: 0.18,
      bloomLod: 3,
      // the canvas centre, on a whole CSS px, so a centre-cropped still puts every line where the live canvas does
      origin: this.opts.origin === "left" ? 0 : Math.round(W / 2) * dpr,
      maxWidth: 0.25,
      weight: true,
      ink: this.palette.paper,
      bg: this.palette.bg,
      ramp: this.ramp,
    });
  }

  /** The scene, with the entrance around it: the falling columns first, then the scene revealed sideways from them. */
  private paint(scene: WorksScene, g: Painter, t: number, W: number, e: Entrance | null): void {
    const size = { W, H: BAND_H };
    if (!e) return scene.draw(g, t, size);
    const c = g.ctx;
    if (g.mode !== "crisp" && e.light > 0.001 && e.front > 0) {
      // light poured down the column: the trail at 0.28, the head brightest over its last 36 units
      const front = Math.min(BAND_H + 36, e.front);
      const head = 36;
      for (const [x0, x1] of e.columns) {
        g.fill((p) => p.rect(x0, 0, x1 - x0, Math.max(0, Math.min(BAND_H, front) - 0.01)), {
          grad: [0, 0, 0, front],
          stops: [
            [0, 0.28],
            [Math.max(0, 1 - head / front), 0.28],
            [1, 0.78],
          ],
        }, e.light);
      }
    }
    if (e.reveal <= 0) return;
    c.save();
    c.beginPath();
    for (const [x0, x1] of e.columns) c.rect(x0 - e.reveal, 0, x1 - x0 + 2 * e.reveal, BAND_H);
    c.clip();
    scene.draw(g, t, size);
    c.restore();
  }

  dispose(): void {
    const gl = this.gl;
    this.lines.dispose();
    this.mask.dispose();
    gl.deleteProgram(this.pack.p);
    for (const t of this.tex) gl.deleteTexture(t);
    if (this.back) gl.deleteTexture(this.back);
    this.layers?.clear();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
