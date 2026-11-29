// A works band drawn in 2D: the scene paints with Canvas 2D (tone in grey, the arm's accent in red),
// once for colour and once for coverage; a small pass packs that into @mourad/render's mask
// (r tone, g line weight, b accent, a coverage) and the LinesPass engraves it, exactly as the site does.
// Scene space: 240 units tall, x = 0 at the band's centre (fit height, crop width).
import { LinesPass, MaskTarget, program, programsReady, fullScreenTriangle, hex } from "./render/index.js";

export const BAND_H = 240;
const TOK = { paper: "#f4f4f1", bg: "#121212", labs: "#2f6bff", studio: "#ff6a4d", robotics: "#ffd21f" };

const FS_PACK = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uCol, uCov, uWt;
void main(){ vec3 c=texture(uCol,uv).rgb; float a=texture(uCov,uv).r; float w=texture(uWt,uv).r;
  if(a<0.002){ o=vec4(0.); return; }
  float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b));
  float tone=clamp(mx/a,0.,1.), sat=mx>0.004?clamp((mx-mn)/mx,0.,1.):0.;
  o=vec4(tone, w>0.002?clamp(w/a,0.,1.):0.5, sat, a); }`;
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=p*0.5+0.5; gl_Position=vec4(p,0.,1.); }`;

/** The painter a scene draws with. Each call fills in both passes; tone 0–1, acc 0–1 (accent share). */
export class Painter {
  constructor(ctx, mode) {
    this.ctx = ctx;
    this.mode = mode; // "col" | "cov" | "wt"
    this.alpha = 1;
    this.weight = 0.5;
  }
  /** Colour of a tone in the colour pass: grey for ink, red-shifted for the accent. */
  css(tone, acc = 0, a = 1) {
    const v = Math.round(Math.max(0, Math.min(1, tone)) * 255);
    const lo = Math.round(v * (1 - acc));
    return a >= 1 ? `rgb(${v},${lo},${lo})` : `rgba(${v},${lo},${lo},${a})`;
  }
  style(paint) {
    if (this.mode === "crisp") return this.crispCss(paint);
    // a paint whose stops carry a third value fades its coverage too (light falling off into the dark)
    const fades = typeof paint === "object" && paint.stops && paint.stops.some((st) => st.length > 2);
    if (this.mode === "cov" || this.mode === "wt") {
      const v = this.mode === "cov" ? 255 : Math.round(this.weight * 255);
      if (!fades) return `rgb(${v},${v},${v})`;
      const g = paint.radial
        ? this.ctx.createRadialGradient(paint.radial[0], paint.radial[1], 0, paint.radial[0], paint.radial[1], paint.radial[2])
        : this.ctx.createLinearGradient(...paint.grad);
      for (const [o, , a = 1] of paint.stops) g.addColorStop(o, `rgba(${v},${v},${v},${a})`);
      return g;
    }
    if (typeof paint === "number") return this.css(paint);
    if (paint.grad) {
      const [x0, y0, x1, y1] = paint.grad;
      const g = this.ctx.createLinearGradient(x0, y0, x1, y1);
      for (const [o, tone, a = 1] of paint.stops) g.addColorStop(o, this.css(tone, paint.acc ?? 0, a));
      return g;
    }
    if (paint.radial) {
      const [x, y, r] = paint.radial;
      const g = this.ctx.createRadialGradient(x, y, 0, x, y, r);
      for (const [o, tone, a = 1] of paint.stops) g.addColorStop(o, this.css(tone, paint.acc ?? 0, a));
      return g;
    }
    return this.css(paint.tone, paint.acc ?? 0);
  }
  /** Real colour for the crisp layer: the tone between ground and paper, or toward the accent. */
  crispCss(paint) {
    const tone = typeof paint === "number" ? paint : paint.tone ?? 1, acc = typeof paint === "number" ? 0 : paint.acc ?? 0;
    const P = [0xf4, 0xf4, 0xf1], B = [0x12, 0x12, 0x12], A = this.accent;
    const c = P.map((p, i) => Math.round(B[i] + ((p * (1 - acc) + A[i] * acc) - B[i]) * tone));
    return `rgb(${c.join(",")})`;
  }
  /** Draws f only on the crisp layer (thin outlines the engraving would lose); f paints with this painter. */
  crisp(f) {
    if (this.mode !== "crisp") return;
    this.inCrisp = true;
    f();
    this.inCrisp = false;
  }
  /** Draws f only in the engraved passes. */
  engraved(f) {
    if (this.mode === "crisp") return;
    f();
  }
  /** Fills a path built by `build(ctx)` (beginPath is done for you). */
  fill(build, paint, alpha = 1) {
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
  stroke(build, paint, width, alpha = 1, dash = null) {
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
  rrect(x, y, w, h, r, paint, alpha = 1) {
    this.fill((c) => c.roundRect(x, y, w, h, r), paint, alpha);
  }
  /** Runs f clipped to the path build(ctx) builds (in every pass). */
  clipTo(build, f) {
    const c = this.ctx;
    c.save();
    c.beginPath();
    build(c);
    c.clip();
    f();
    c.restore();
  }
  /** Runs f with everything it fills hiding the crisp layer beneath (for forms in front). */
  occlude(f) {
    const o = this.occluding;
    this.occluding = true;
    f();
    this.occluding = o;
  }
  /** Runs f with a lower line weight (thinner, brighter lines) for what it paints. */
  withWeight(w, f) {
    const o = this.weight;
    this.weight = w;
    f();
    this.weight = o;
  }
}

export class Band2D {
  constructor(canvas, arm, { dpr = devicePixelRatio || 1 } = {}) {
    this.canvas = canvas;
    this.arm = arm;
    this.dpr = dpr;
    const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true });
    this.gl = gl;
    this.lines = new LinesPass(gl, "ground");
    this.mask = new MaskTarget(gl);
    this.pack = program(gl, VS, FS_PACK, ["p"]);
    this.tri = fullScreenTriangle(gl, 0);
    this.src = ["col", "cov", "wt"].map(() => document.createElement("canvas"));
    this.overlay = document.createElement("canvas");
    this.overlay.style.cssText = "position:absolute;left:0;top:0;pointer-events:none";
    canvas.after(this.overlay);
    this.tex = this.src.map(() => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    });
  }
  ready() {
    return programsReady(this.gl);
  }
  /** The band as one image (engraving + crisp layer), for captures. */
  composite() {
    const c = document.createElement("canvas");
    c.width = this.canvas.width;
    c.height = this.canvas.height;
    const x = c.getContext("2d");
    x.fillStyle = TOK.bg;
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(this.canvas, 0, 0);
    x.drawImage(this.overlay, 0, 0);
    return c;
  }
  /** Draws scene at time t. W in CSS px; the band is always 240 tall. */
  draw(scene, t, W) {
    const { gl, dpr } = this;
    const cw = Math.round(W * dpr), ch = Math.round(BAND_H * dpr);
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
      this.canvas.style.width = `${W}px`;
      this.canvas.style.height = `${BAND_H}px`;
    }
    ["col", "cov", "wt"].forEach((mode, i) => {
      const cv = this.src[i];
      cv.width = cw;
      cv.height = ch;
      const ctx = cv.getContext("2d");
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, cw, ch);
      ctx.setTransform(dpr, 0, 0, dpr, (W / 2) * dpr, 0);
      scene.draw(new Painter(ctx, mode), t, { W, H: BAND_H });
    });
    this.mask.ensure(cw, ch);
    {
      const ov = this.overlay;
      ov.width = cw;
      ov.height = ch;
      ov.style.width = `${W}px`;
      ov.style.height = `${BAND_H}px`;
      const ctx = ov.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, (W / 2) * dpr, 0);
      const g = new Painter(ctx, "crisp");
      g.accent = hex(TOK[this.arm]).map((x) => Math.round(x * 255));
      scene.draw(g, t, { W, H: BAND_H });
    }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    this.src.forEach((cv, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, this.tex[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    });
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    this.mask.begin();
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(this.pack.p);
    gl.uniform1i(this.pack.u.uCol, 0);
    gl.uniform1i(this.pack.u.uCov, 1);
    gl.uniform1i(this.pack.u.uWt, 2);
    gl.bindVertexArray(this.tri);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    const accent = hex(TOK[this.arm]);
    const ramp = new Float32Array(15);
    for (let i = 0; i < 5; i++) ramp.set(accent, i * 3);
    this.lines.draw(this.mask, this.canvas, {
      spacing: Math.max(2, Math.round(4 * dpr)),
      bloom: 0.18,
      bloomLod: 3,
      origin: 0,
      maxWidth: 0.25,
      weight: true,
      ink: hex(TOK.paper),
      bg: hex(TOK.bg),
      ramp,
    });
  }
}
