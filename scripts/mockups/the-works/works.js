// The works, mockup renderer (docs/design/mourad-com/09-the-works.md). NOT production code.
// It mounts one canvas in each card's works band of the running app and draws one frame of a
// work at time t (and an optional hover), through the real engraving pipeline of @mourad/render:
// the subject is drawn into a MaskTarget (tone, accent mix, coverage), then LinesPass engraves it
// in the wordmark's bars. The geometry is procedural stand-in geometry for the mockups only; the
// build models it as the spec says. Usage (from the capture script):
//   const w = await import(".../works.js"); await w.mount({ t: 2.2, hover: { studio: "check" } });
import { LinesPass, MaskTarget, M4, program, programsReady, project, clamp, sstep } from "./render/index.js";

const STEMS = [
  [3.93, 4.24], [12.12, 15.21], [22.98, 25.09], [31.36, 33.38], [43.35, 45.38],
  [51.6, 53.59], [63.65, 65.43], [72.93, 75.0], [81.7, 83.99], [93.73, 95.77],
];
const BAND_H = 240;
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.trim().slice(i, i + 2), 16) / 255);
const easeOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3); // stands in for --ease-out in a mockup
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

/* ---------- meshes ---------- */
class Mesh {
  p = [];
  n = [];
  s = [];
  quad(a, b, c, d, nrm, s = [0, 0, 0, 0]) {
    for (const [v, k] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]]) {
      this.p.push(...v);
      this.n.push(...nrm);
      this.s.push(s[k]);
    }
  }
  box(cx, cy, cz, sx, sy, sz) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
    return this;
  }
  /** A cylinder along y. */
  cyl(cx, cy, cz, r, h, segs = 24) {
    const y0 = cy - h / 2, y1 = cy + h / 2;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2, b = ((i + 1) / segs) * Math.PI * 2;
      const pa = [cx + r * Math.cos(a), cz + r * Math.sin(a)], pb = [cx + r * Math.cos(b), cz + r * Math.sin(b)];
      const m = (a + b) / 2;
      this.quad([pa[0], y0, pa[1]], [pb[0], y0, pb[1]], [pb[0], y1, pb[1]], [pa[0], y1, pa[1]], [Math.cos(m), 0, Math.sin(m)]);
      this.quad([cx, y1, cz], [cx, y1, cz], [pb[0], y1, pb[1]], [pa[0], y1, pa[1]], [0, 1, 0]);
    }
    return this;
  }
  /** A cylinder along z (a wheel, a ring seen face-on). */
  cylZ(cx, cy, cz, r, d, segs = 24) {
    const z0 = cz - d / 2, z1 = cz + d / 2;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2, b = ((i + 1) / segs) * Math.PI * 2, m = (a + b) / 2;
      const pa = [cx + r * Math.cos(a), cy + r * Math.sin(a)], pb = [cx + r * Math.cos(b), cy + r * Math.sin(b)];
      this.quad([pa[0], pa[1], z0], [pb[0], pb[1], z0], [pb[0], pb[1], z1], [pa[0], pa[1], z1], [Math.cos(m), Math.sin(m), 0]);
      this.quad([cx, cy, z1], [cx, cy, z1], [pa[0], pa[1], z1], [pb[0], pb[1], z1], [0, 0, 1]);
    }
    return this;
  }
  /** A flat strip along a polyline in a plane (XZ at height y, or XY at depth z), with arc length in s. */
  strip(points, w, { y = null, z = null } = {}) {
    let s = 0;
    const P = (u, v) => (y !== null ? [u, y, v] : [u, v, z]);
    const N = y !== null ? [0, 1, 0] : [0, 0, 1];
    for (let i = 0; i + 1 < points.length; i++) {
      const [ax, ay] = points[i], [bx, by] = points[i + 1];
      const L = Math.hypot(bx - ax, by - ay) || 1;
      const nx = (-(by - ay) / L) * (w / 2), ny = ((bx - ax) / L) * (w / 2);
      const ex = ((bx - ax) / L) * (w / 2), ey = ((by - ay) / L) * (w / 2);
      // Each segment is extended by half the width so corners close.
      this.quad(P(ax - nx - ex, ay - ny - ey), P(bx - nx + ex, by - ny + ey), P(bx + nx + ex, by + ny + ey), P(ax + nx - ex, ay + ny - ey), N, [s, s + L, s + L, s]);
      s += L;
    }
    return s;
  }
}

/* ---------- GL ---------- */
const VS = `#version 300 es
in vec3 aP; in vec3 aN; in float aS; uniform mat4 uVP, uM; out vec3 vN; out float vS; out vec3 vW;
void main(){ vec4 w=uM*vec4(aP,1.); vW=w.xyz; vN=mat3(uM)*aN; vS=aS; gl_Position=uVP*w; }`;
const FS = `#version 300 es
precision highp float; in vec3 vN; in float vS; in vec3 vW; out vec4 o;
uniform float uTone, uAmb, uAccent, uGrow, uPulse, uRough; uniform vec3 uL; uniform vec4 uReveal; uniform vec2 uView;
uniform vec4 uFin[8]; uniform int uFinN;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
void main(){
  if(uGrow>=0. && vS>uGrow) discard;
  vec2 fc=gl_FragCoord.xy; float yTop=uView.y-fc.y;
  if(uReveal.w>0. && (abs(fc.x-uReveal.x)>uReveal.y || yTop>uReveal.z)) discard;
  float lam=max(dot(normalize(vN),normalize(uL)),0.);
  float t=uTone*(uAmb+(1.-uAmb)*lam);
  if(uPulse>-1.) t+=0.9*exp(-pow((vS-uPulse)/9.,2.));
  if(uRough>0.){ bool fin=false; for(int i=0;i<8;i++){ if(i>=uFinN) break; vec4 f=uFin[i]; if(vW.x>f.x&&vW.x<f.y&&vW.y>f.z&&vW.y<f.w) fin=true; }
    if(!fin){ float r=n2(vW.xy*vec2(0.5,0.09))*0.6+n2(vW.xy*vec2(1.3,0.31))*0.4; t*=step(0.47,r)*(0.5+1.2*r); } else t*=1.5; }
  o=vec4(clamp(t,0.,1.),0.5,uAccent,1.); }`;
// The light falling into the band: the stem columns, a bright head and a dim trail.
const FS_COL = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform vec2 uView; uniform float uFront, uAlpha, uDpr; uniform vec4 uCol[5]; uniform int uN;
void main(){ vec2 fc=gl_FragCoord.xy; float yTop=uView.y-fc.y; bool inCol=false;
  for(int i=0;i<5;i++){ if(i>=uN) break; if(fc.x>=uCol[i].x&&fc.x<=uCol[i].y) inCol=true; }
  if(!inCol||yTop>uFront) discard;
  float head=smoothstep(uFront-36.*uDpr,uFront,yTop); float t=(0.28+0.5*head)*uAlpha; if(t<0.01) discard;
  o=vec4(t,0.5,0.,1.); }`;
const VS_TRI = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=p*0.5+0.5; gl_Position=vec4(p,0.,1.); }`;

function camera(W, H, { el, yaw, dist, target = [0, 0, 0], fov = 22 }) {
  const e = [target[0] + dist * Math.cos(el) * Math.sin(yaw), target[1] + dist * Math.sin(el), target[2] + dist * Math.cos(el) * Math.cos(yaw)];
  return M4.mul(M4.persp((fov * Math.PI) / 180, W / H, 10, 5000), M4.lookAt(e, target, [0, 1, 0]));
}

/** A model matrix that maps a unit box's y axis onto the segment a→b (a beam between joints). */
function beamM(a, b) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L = Math.hypot(...d) || 1;
  const y = d.map((x) => x / L);
  const ref = Math.abs(y[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let x = [ref[1] * y[2] - ref[2] * y[1], ref[2] * y[0] - ref[0] * y[2], ref[0] * y[1] - ref[1] * y[0]];
  const xl = Math.hypot(...x);
  x = x.map((v) => v / xl);
  const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  return { m: new Float32Array([...x, 0, ...y.map((v) => v * L), 0, ...z, 0, ...m, 1]), L };
}

class Band {
  constructor(card, arm) {
    this.card = card;
    this.arm = arm;
    this.band = card.querySelector("[data-works-band]");
    card.style.setProperty("--band-h", `${BAND_H}px`);
    this.band.style.position = "relative";
    this.canvas = document.createElement("canvas");
    this.canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    this.band.append(this.canvas);
    this.labels = document.createElement("span");
    this.labels.style.cssText = "position:absolute;inset:0;pointer-events:none";
    this.band.append(this.labels);
    const gl = this.canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true, alpha: true });
    this.gl = gl;
    this.prog = program(gl, VS, FS, ["aP", "aN", "aS"]);
    this.colProg = program(gl, VS_TRI, FS_COL, ["p"]);
    this.lines = new LinesPass(gl, "ground");
    this.mask = new MaskTarget(gl);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.tri = vao;
    this.meshes = new Map();
  }
  get W() {
    return this.band.clientWidth;
  }
  upload(key, mesh) {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const put = (data, loc, size) => {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };
    put(mesh.p, 0, 3);
    put(mesh.n, 1, 3);
    put(mesh.s, 2, 1);
    gl.bindVertexArray(null);
    this.meshes.set(key, { vao, count: mesh.p.length / 3 });
  }
  /** The stem columns that cross this band, in band CSS px. */
  stems() {
    const wm = document.querySelector("[data-wordmark]").getBoundingClientRect();
    const r = this.band.getBoundingClientRect();
    return STEMS.map(([a, b]) => [wm.left + (a / 100) * wm.width - r.left, wm.left + (b / 100) * wm.width - r.left])
      .filter(([a, b]) => b > 0 && a < r.width)
      .map(([a, b]) => [Math.max(0, a), Math.min(r.width, b)]);
  }
  label(text, x, y, { align = "center" } = {}) {
    const s = document.createElement("span");
    s.textContent = text;
    const tx = align === "center" ? "-50%" : align === "right" ? "-100%" : "0";
    s.style.cssText = `position:absolute;left:${x}px;top:${y}px;transform:translate(${tx},-100%);font:400 11px/1 var(--mono);color:var(--ink-soft);white-space:nowrap`;
    this.labels.append(s);
  }
  draw(frame) {
    const gl = this.gl;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = this.W, H = BAND_H;
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    this.labels.textContent = "";
    this.mask.ensure(this.canvas.width, this.canvas.height);
    this.mask.begin();
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    const view = [this.canvas.width, this.canvas.height];
    // 1. The falling light, under everything (the parts overwrite it where they are drawn).
    if (frame.columns && frame.columns.alpha > 0) {
      const cols = this.stems();
      const u = this.colProg.u;
      gl.useProgram(this.colProg.p);
      gl.depthMask(false);
      gl.uniform2fv(u.uView, view);
      gl.uniform1f(u.uFront, frame.columns.front * H * dpr);
      gl.uniform1f(u.uAlpha, frame.columns.alpha);
      gl.uniform1f(u.uDpr, dpr);
      const flat = new Float32Array(20);
      cols.slice(0, 5).forEach(([a, b], i) => flat.set([a * dpr, b * dpr, 0, 0], i * 4));
      gl.uniform4fv(u.uCol, flat);
      gl.uniform1i(u.uN, Math.min(5, cols.length));
      gl.bindVertexArray(this.tri);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.depthMask(true);
    }
    // 2. The parts.
    const u = this.prog.u;
    gl.useProgram(this.prog.p);
    gl.uniformMatrix4fv(u.uVP, false, frame.vp);
    gl.uniform2fv(u.uView, view);
    gl.uniform3fv(u.uL, frame.light ?? [0.35, 0.8, 0.5]);
    for (const d of frame.draws) {
      const mesh = this.meshes.get(d.mesh);
      if (!mesh || d.tone <= 0) continue;
      gl.uniformMatrix4fv(u.uM, false, d.m ?? M4.T(0, 0, 0));
      gl.uniform1f(u.uTone, d.tone);
      gl.uniform1f(u.uAmb, d.amb ?? 0.45);
      gl.uniform1f(u.uAccent, d.accent ?? 0);
      gl.uniform1f(u.uGrow, d.grow ?? -1);
      gl.uniform1f(u.uPulse, d.pulse ?? -2);
      gl.uniform1f(u.uRough, d.rough ? 1 : 0);
      const fin = new Float32Array(32);
      (d.fin ?? []).slice(0, 8).forEach((f, i) => fin.set(f, i * 4));
      gl.uniform4fv(u.uFin, fin);
      gl.uniform1i(u.uFinN, Math.min(8, (d.fin ?? []).length));
      const rv = d.reveal;
      gl.uniform4fv(u.uReveal, rv ? [rv.x * dpr, rv.r * dpr, rv.front * dpr, 1] : [0, 0, 0, 0]);
      gl.bindVertexArray(mesh.vao);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    gl.bindVertexArray(null);
    // 3. Engrave, in the wordmark's bars: period from the page's own token, 2 px of 4.
    const period = parseFloat(getComputedStyle(this.card).getPropertyValue("--bar-period")) || 4;
    const css = getComputedStyle(this.card);
    const accent = hexRgb(css.getPropertyValue(`--${this.arm}`));
    const ramp = new Float32Array(15);
    for (let i = 0; i < 5; i++) ramp.set(accent, i * 3);
    this.lines.draw(this.mask, this.canvas, {
      spacing: Math.max(2, Math.round(period * dpr)),
      bloom: 0.18,
      bloomLod: 3,
      origin: 0,
      maxWidth: 0.25,
      ink: hexRgb(css.getPropertyValue("--paper")),
      bg: hexRgb(css.getPropertyValue("--bg-1")),
      ramp,
    });
    for (const l of frame.labels ?? []) this.label(l.text, l.x, l.y, l);
  }
}

/* ---------- Labs: the board ---------- */
function labs(band) {
  const W = band.W;
  const bw = Math.min(262, W * 0.66), bd = 138, th = 6;
  const top = th / 2;
  const parts = [];
  const add = (key, kind, mesh, at, opts = {}) => {
    band.upload(key, mesh);
    parts.push({ key, kind, at, ...opts });
  };
  band.upload("board", new Mesh().box(0, 0, 0, bw, th, bd));
  const holes = new Mesh();
  for (const [x, z] of [[-bw / 2 + 10, -bd / 2 + 10], [bw / 2 - 10, -bd / 2 + 10], [-bw / 2 + 10, bd / 2 - 10], [bw / 2 - 10, bd / 2 - 10]]) holes.cyl(x, top + 0.3, z, 4.2, 0.6, 20);
  band.upload("holes", holes);
  const L = bw / 300;
  // Parts, with where their pads are (board coords), seat order and what they are called.
  const ic = [-40 * L, -6];
  const icM = new Mesh().box(ic[0], top + 3, ic[1], 44, 6, 44);
  const icPins = new Mesh();
  for (let i = 0; i < 9; i++) {
    const o = -18 + i * 4.5;
    icPins.box(ic[0] + o, top + 0.8, ic[1] - 25, 1.6, 1.6, 6).box(ic[0] + o, top + 0.8, ic[1] + 25, 1.6, 1.6, 6);
    icPins.box(ic[0] - 25, top + 0.8, ic[1] + o, 6, 1.6, 1.6).box(ic[0] + 25, top + 0.8, ic[1] + o, 6, 1.6, 1.6);
  }
  icM.p.push(...icPins.p); icM.n.push(...icPins.n); icM.s.push(...icPins.s);
  add("ic", "microcontroller", icM, ic, { h: 6, order: 0 });
  const xt = [40 * L, -42];
  add("xtal", "crystal", new Mesh().box(xt[0], top + 3, xt[1], 20, 6, 8), xt, { h: 6, order: 1 });
  const reg = [92 * L, 18];
  add("reg", "regulator", new Mesh().box(reg[0], top + 2.5, reg[1], 16, 5, 11).box(reg[0], top + 0.5, reg[1] - 9, 12, 1, 6), reg, { h: 5, order: 2 });
  const capE = [118 * L, -36];
  add("cape", "capacitor", new Mesh().cyl(capE[0], top + 11, capE[1], 9, 22, 28), capE, { h: 22, order: 5 });
  const r1 = [30 * L, 22], r2 = [30 * L, 40], c1 = [-2 * L, 46];
  add("r1", "resistor", new Mesh().box(r1[0], top + 1.6, r1[1], 11, 3.2, 5.5), r1, { h: 3, order: 3 });
  add("r2", "resistor", new Mesh().box(r2[0], top + 1.6, r2[1], 11, 3.2, 5.5), r2, { h: 3, order: 4 });
  add("c1", "capacitor", new Mesh().box(c1[0], top + 2, c1[1], 8, 4, 5), c1, { h: 4, order: 3 });
  const hd = [-122 * L, 30];
  const hdr = new Mesh().box(hd[0], top + 4, hd[1], 8, 8, 34);
  for (let i = 0; i < 5; i++) hdr.box(hd[0], top + 12, hd[1] - 13 + i * 6.5, 1.6, 16, 1.6);
  add("hdr", "header", hdr, hd, { h: 20, order: 6 });
  // Traces: 45° routing between pads, each with the parts it joins (its dependencies).
  const T = [
    { a: "ic", b: "xtal", pts: [[ic[0] + 26, ic[1] - 12], [ic[0] + 40, ic[1] - 12], [xt[0] - 22, xt[1] + 8], [xt[0] - 10, xt[1] + 8]] },
    { a: "ic", b: "r1", pts: [[ic[0] + 26, ic[1] + 4], [ic[0] + 44, ic[1] + 4], [r1[0] - 18, r1[1]], [r1[0] - 6, r1[1]]] },
    { a: "ic", b: "r2", pts: [[ic[0] + 26, ic[1] + 12], [ic[0] + 36, ic[1] + 12], [r2[0] - 24, r2[1]], [r2[0] - 6, r2[1]]] },
    { a: "r1", b: "reg", pts: [[r1[0] + 6, r1[1]], [reg[0] - 24, r1[1]], [reg[0] - 10, reg[1] + 2]] },
    { a: "reg", b: "cape", pts: [[reg[0] + 4, reg[1] - 12], [reg[0] + 4, capE[1] + 22], [capE[0] - 8, capE[1] + 10]] },
    { a: "ic", b: "c1", pts: [[ic[0] + 8, ic[1] + 26], [ic[0] + 8, c1[1] - 10], [c1[0] - 6, c1[1]]] },
    { a: "ic", b: "hdr", pts: [[ic[0] - 26, ic[1] + 8], [hd[0] + 22, ic[1] + 8], [hd[0] + 6, hd[1] - 6]] },
    { a: "ic", b: "hdr", pts: [[ic[0] - 26, ic[1] - 4], [hd[0] + 30, ic[1] - 4], [hd[0] + 30, hd[1] - 20], [hd[0] + 6, hd[1] - 20]] },
    { a: "ic", b: "c1", pts: [[ic[0] - 8, ic[1] + 26], [ic[0] - 8, c1[1] + 6], [c1[0] - 6, c1[1] + 6]] },
  ];
  T.forEach((tr, i) => {
    const m = new Mesh();
    tr.len = m.strip(tr.pts, 2.4, { y: top + 0.25 });
    band.upload(`t${i}`, m);
    const pads = new Mesh();
    for (const p of [tr.pts[0], tr.pts[tr.pts.length - 1]]) pads.box(p[0], top + 0.3, p[1], 4.6, 0.6, 4.6);
    band.upload(`p${i}`, pads);
  });
  const vp = camera(W, BAND_H, { el: 0.98, yaw: -0.3, dist: 610, target: [6, 0, -8] });
  const scr = (x, y, z) => {
    const [sx, sy] = project(vp, [x, y, z], W, BAND_H);
    return { x: sx, y: sy };
  };
  const stems = band.stems();
  const nearest = (x) => stems.reduce((b, s) => (Math.abs((s[0] + s[1]) / 2 - x) < Math.abs(b - x) ? (s[0] + s[1]) / 2 : b), W / 2);
  // The schedule (s): the light falls 0–0.6; the board engraves 0.4–1.3; traces route 1.1–2.9
  // (each starts when its source pad exists); parts seat 2.4–4.4, each only once every trace to
  // its pads is complete; the light leaves 1.4–2.0.
  return (t, hover) => {
    const draws = [];
    const front = easeOut(seg(t, 0, 0.6));
    const bc = scr(0, top, 0);
    const boardR = easeOut(seg(t, 0.4, 1.3)) * W;
    draws.push({ mesh: "board", tone: 0.15, amb: 0.75, reveal: t < 1.3 ? { x: nearest(bc.x), r: boardR, front: front * BAND_H } : null });
    draws.push({ mesh: "holes", tone: 0.05 * (boardR > 10 ? 1 : 0), amb: 1 });
    const traceStart = (i) => 1.1 + i * 0.16;
    const traceDone = T.map((tr, i) => traceStart(i) + tr.len / 120);
    T.forEach((tr, i) => {
      const g = (t - traceStart(i)) * 120;
      if (g <= 0) return;
      const lit = hover && (tr.a === hover || tr.b === hover);
      const pulse = lit ? ((t * 220) % (tr.len + 40)) - 20 : null;
      draws.push({ mesh: `p${i}`, tone: 0.95, amb: 0.8 });
      draws.push({ mesh: `t${i}`, tone: lit ? 0.95 : 0.78, amb: 0.9, grow: g, pulse: pulse ?? -2, accent: lit ? 0.5 : 0 });
    });
    const labels = [];
    for (const p of parts) {
      const ready = Math.max(2.4, ...T.map((tr, i) => (tr.a === p.key || tr.b === p.key ? traceDone[i] : 0)));
      const at = Math.max(ready, 2.4 + p.order * 0.3);
      const k = easeOut(seg(t, at, at + 0.42));
      if (k <= 0) continue;
      const lift = (1 - k) * 26;
      const lit = hover === p.key;
      const body = { kind: p.kind };
      draws.push({ mesh: p.key, tone: (p.key === "ic" ? 0.62 : 0.95) * (lit ? 1.3 : 1) * Math.min(1, k * 2), amb: 0.45, m: M4.T(0, lift, 0), accent: lit ? 0.5 : 0 });
      if (lit) {
        const s = scr(p.at[0], top + p.h + 10, p.at[1]);
        labels.push({ text: body.kind, x: s.x, y: s.y - 22 });
      }
    }
    if (hover) {
      const p = parts.find((x) => x.key === hover);
      const tip = [p.at[0] + 4, top + p.h, p.at[1] + 2];
      const probe = beamM(tip, [tip[0] + 26, tip[1] + 54, tip[2] + 30]);
      if (!band.meshes.has("probe")) band.upload("probe", new Mesh().cyl(0, 0, 0, 0.5, 1, 12));
      const m = M4.mul(probe.m, new Float32Array([2.2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 2.2, 0, 0, 0, 0, 1]));
      draws.push({ mesh: "probe", tone: 0.95, amb: 0.6, m });
    }
    const alpha = 1 - seg(t, 1.4, 2.0);
    return { vp, draws, labels, columns: { front, alpha } };
  };
}

/* ---------- Studio: the interface, then the workflow ---------- */
function studio(band) {
  const W = band.W;
  const ww = Math.min(196, W * 0.47), wh = 150;
  const x0 = -W / 2 + 26, y0 = -wh / 2 + 4;
  const P = (key, x, y, w, h, d = 2, z = 0) => {
    band.upload(key, new Mesh().box(x + w / 2, y + h / 2, z + d / 2, w, h, d));
    return { key, x, y, w, h };
  };
  const frame = P("frame", x0, y0, ww, wh, 2, -2);
  const bar = P("bar", x0 + 6, y0 + wh - 14, ww - 12, 7, 2);
  const side = P("side", x0 + 6, y0 + 8, 40, wh - 28, 2);
  const head = P("head", x0 + 54, y0 + wh - 44, ww - 60, 22, 3);
  const cardA = P("cardA", x0 + 54, y0 + 44, (ww - 66) / 2, 46, 3);
  const cardB = P("cardB", x0 + 60 + (ww - 66) / 2, y0 + 44, (ww - 66) / 2, 46, 3);
  const btn = P("btn", x0 + ww - 54, y0 + 12, 46, 16, 4);
  const textM = new Mesh();
  for (const c of [cardA, cardB]) for (let i = 0; i < 3; i++) textM.box(c.x + 8 + (c.w - 16) * (i === 2 ? 0.3 : 0.5), c.y + c.h - 12 - i * 9, 4.5, (c.w - 16) * (i === 2 ? 0.6 : 1), 2.6, 1);
  for (let i = 0; i < 4; i++) textM.box(side.x + 20, side.y + side.h - 14 - i * 12, 3, 26, 3, 1);
  band.upload("text", textM);
  const panels = [frame, bar, side, head, cardA, cardB, btn];
  // The workflow: in → model → tool | check → out, on the same plane, right of the window.
  const gx = x0 + ww + 20, gw = W / 2 - 16 - gx;
  const nodes = {
    in: [gx + 14, 42], model: [gx + gw * 0.48, 42], tool: [gx + gw * 0.3, -40], check: [gx + gw * 0.72, -40], out: [gx + gw - 14, 42],
  };
  for (const [k, [x, y]] of Object.entries(nodes)) {
    const m = new Mesh().box(x, y, 2, k === "model" ? 40 : 28, k === "model" ? 32 : 22, 4);
    if (k === "model") m.cylZ(x, y, 5, 9, 2, 28).cylZ(x, y, 5.5, 4, 2, 20);
    band.upload(`n_${k}`, m);
  }
  const E = {
    "in-model": [nodes.in, nodes.model],
    "model-tool": [nodes.model, nodes.tool],
    "tool-check": [nodes.tool, nodes.check],
    "check-out": [nodes.check, nodes.out],
    "model-out": [nodes.model, nodes.out],
  };
  // Edges run straight or at 45°: thin horizontal strokes break into dots under vertical hairlines.
  const elbow = ([ax, ay], [bx, by]) => {
    const dx = bx - ax, dy = by - ay;
    if (!dy || !dx) return [[ax, ay], [bx, by]];
    // The longer leg runs straight (vertical strokes engrave cleanly), the rest at 45°.
    return Math.abs(dx) >= Math.abs(dy) ? [[ax, ay], [bx - Math.sign(dx) * Math.abs(dy), ay], [bx, by]] : [[ax, ay], [ax, by - Math.sign(dy) * Math.abs(dx)], [bx, by]];
  };
  const len = {};
  for (const [k, [a, b]] of Object.entries(E)) {
    const m = new Mesh();
    len[k] = m.strip(elbow(a, b), 3.6, { z: 1 });
    band.upload(`e_${k}`, m);
  }
  band.upload("token", new Mesh().cylZ(0, 0, 0, 3.6, 2, 20));
  const vp = camera(W, BAND_H, { el: 0.1, yaw: -0.2, dist: 610, target: [0, 0, 0] });
  const scr = (x, y) => project(vp, [x, y, 0], W, BAND_H);
  const stems = band.stems();
  const nearest = (x) => stems.reduce((b, s) => (Math.abs((s[0] + s[1]) / 2 - x) < Math.abs(b - x) ? (s[0] + s[1]) / 2 : b), W / 2);
  const route = (via) => (via === "check" || via === "tool" ? ["in-model", "model-tool", "tool-check", "check-out"] : ["in-model", "model-out"]);
  const pointAt = (k, s) => {
    const pts = elbow(...E[k]);
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      const L = Math.hypot(bx - ax, by - ay);
      if (s <= L) return [ax + ((bx - ax) * s) / L, ay + ((by - ay) * s) / L];
      s -= L;
    }
    return pts[pts.length - 1];
  };
  // Schedule (s): the light falls 0–0.6; the frame engraves 0.4–1.1; panels snap 1.0–2.1 (90 ms
  // apart, 260 ms each); nodes 2.1–2.6; edges draw 2.4–3.2; one run, node to node, 3.3–4.5.
  return (t, hover) => {
    const draws = [];
    const front = easeOut(seg(t, 0, 0.6));
    const fc = scr(frame.x + frame.w / 2, 0);
    const R = easeOut(seg(t, 0.4, 1.1)) * W;
    draws.push({ mesh: "frame", tone: 0.26, amb: 0.7, reveal: t < 1.1 ? { x: nearest(fc[0]), r: R, front: front * BAND_H } : null });
    panels.slice(1).forEach((p, i) => {
      const k = easeOut(seg(t, 1.0 + i * 0.09, 1.26 + i * 0.09));
      if (k <= 0) return;
      const pressed = hover === "btn" && p.key === "btn";
      const open = hover === "cardB" && p.key === "cardB";
      const tone = { bar: 0.5, side: 0.34, head: 0.56, cardA: 0.46, cardB: 0.46, btn: 0.86 }[p.key];
      let m = M4.T(0, 0, (1 - k) * 22 - (pressed ? 1.6 : 0));
      if (open) m = M4.mul(M4.T(0, p.y + p.h, 0), M4.mul(new Float32Array([1, 0, 0, 0, 0, 1.45, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), M4.T(0, -(p.y + p.h), 0)));
      draws.push({ mesh: p.key, tone: tone * (pressed ? 0.8 : 1) * k, amb: 0.55, m, accent: pressed || open ? 0.5 : 0 });
    });
    const tk = easeOut(seg(t, 1.9, 2.2));
    if (tk > 0) draws.push({ mesh: "text", tone: 0.7 * tk, amb: 0.8 });
    const active = hover && hover in nodes ? route(hover) : route("check");
    Object.keys(nodes).forEach((k, i) => {
      const a = easeOut(seg(t, 2.1 + i * 0.08, 2.4 + i * 0.08));
      if (a <= 0) return;
      const lit = hover === k;
      draws.push({ mesh: `n_${k}`, tone: (k === "model" ? 0.62 : 0.5) * a * (lit ? 1.4 : 1), amb: 0.5, m: M4.T(0, 0, (1 - a) * 14), accent: lit ? 0.5 : 0 });
    });
    Object.keys(E).forEach((k, i) => {
      const g = (t - 2.4 - i * 0.1) * 140;
      if (g <= 0) return;
      const on = active.includes(k);
      draws.push({ mesh: `e_${k}`, tone: on ? 0.72 : 0.34, amb: 0.9, grow: g, accent: hover && on ? 0.4 : 0 });
    });
    // The token: one run along the active route (hover: the route through the node pointed at).
    const runT = hover ? 0.62 : seg(t, 3.3, 4.5);
    if ((t > 3.3 && t < 4.5) || hover) {
      const total = active.reduce((s, k) => s + len[k], 0);
      let s = runT * total;
      let k = active[0];
      for (const e of active) {
        k = e;
        if (s <= len[e]) break;
        s -= len[e];
      }
      const [x, y] = pointAt(k, Math.min(s, len[k]));
      draws.push({ mesh: "token", tone: 1, amb: 1, m: M4.T(x, y, 4), accent: hover ? 0.5 : 0 });
    }
    const alpha = 1 - seg(t, 1.6, 2.2);
    return { vp, draws, columns: { front, alpha }, light: [0.4, 0.6, 0.9] };
  };
}

/* ---------- Robotics: the robot and the wall ---------- */
function robotics(band) {
  const W = band.W;
  const wallZ = -70, wl = -W * 0.42, wr = W / 2 + 90;
  // A wall panel, not the whole band: the robot reads against the card's own ground at its right.
  band.upload("wall", new Mesh().box((wl + wr) / 2, 100, wallZ - 4, wr - wl, 200, 8));
  band.upload("unit", new Mesh().box(0, 0, 0, 1, 1, 1));
  band.upload("cylY", new Mesh().cyl(0, 0, 0, 1, 1, 28));
  band.upload("wheel", new Mesh().cylZ(0, 0, 0, 1, 1, 28));
  band.upload("target", new Mesh().cylZ(0, 0, 0, 1, 1, 32));
  const base = [W * 0.12, 0, 26];
  const yS = 96; // shoulder height
  const L1 = 84, L2 = 72, LW = 16, PAD = 4;
  const S = (k) => new Float32Array([k[0], 0, 0, 0, 0, k[1], 0, 0, 0, 0, k[2], 0, 0, 0, 0, 1]);
  /** Analytic IK: turret yaw, shoulder and elbow pitch (elbow up), wrist pitch and yaw so the pad lies flat on the wall. */
  const ik = (tx, ty, standoff = 0) => {
    const wr = [tx, ty, wallZ + PAD + LW + standoff];
    const dx = wr[0] - base[0], dz = wr[2] - base[2];
    const yaw = Math.atan2(dx, -dz);
    const r = Math.hypot(dx, dz), h = wr[1] - yS;
    const d = clamp(Math.hypot(r, h), 10, L1 + L2 - 0.5);
    const c2 = clamp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1);
    const el = -Math.acos(c2);
    const sh = Math.atan2(h, r) - Math.atan2(L2 * Math.sin(el), L1 + L2 * Math.cos(el));
    return { yaw, sh, el, wr };
  };
  const pose = (q) => {
    const f = [Math.sin(q.yaw), 0, -Math.cos(q.yaw)];
    const sh = [base[0], yS, base[2]];
    const e = [sh[0] + f[0] * L1 * Math.cos(q.sh), sh[1] + L1 * Math.sin(q.sh), sh[2] + f[2] * L1 * Math.cos(q.sh)];
    const a2 = q.sh + q.el;
    const w = [e[0] + f[0] * L2 * Math.cos(a2), e[1] + L2 * Math.sin(a2), e[2] + f[2] * L2 * Math.cos(a2)];
    const tool = [w[0], w[1], w[2] - LW];
    return { sh, e, w, tool };
  };
  const vp = camera(W, BAND_H, { el: 0.2, yaw: -0.5, dist: 700, target: [-W * 0.02, 86, -14] });
  const scrToWall = (x, y) => {
    // The point on the wall under a band pixel (for the hover target).
    const inv = M4.inv(vp);
    const nx = (x / W) * 2 - 1, ny = 1 - (y / BAND_H) * 2;
    const a = M4.apply4(inv, [nx, ny, -1, 1]), b = M4.apply4(inv, [nx, ny, 1, 1]);
    const A = [a[0] / a[3], a[1] / a[3], a[2] / a[3]], B = [b[0] / b[3], b[1] / b[3], b[2] / b[3]];
    const k = (wallZ - A[2]) / (B[2] - A[2]);
    return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k];
  };
  const stripW = 26, x1 = base[0] - 84;
  const passes = [
    { x: x1, from: 34, to: 176, t0: 1.7, t1: 2.5 },
    { x: x1 + stripW, from: 176, to: 34, t0: 2.65, t1: 3.45 },
    { x: x1 + 2 * stripW, from: 34, to: 176, t0: 3.6, t1: 4.4 },
  ];
  const park = ik(base[0] + 8, 120, 34);
  const stems = band.stems();
  const nearest = (x) => stems.reduce((b, s) => (Math.abs((s[0] + s[1]) / 2 - x) < Math.abs(b - x) ? (s[0] + s[1]) / 2 : b), W / 2);
  const lerpQ = (a, b, k) => ({ yaw: a.yaw + (b.yaw - a.yaw) * k, sh: a.sh + (b.sh - a.sh) * k, el: a.el + (b.el - a.el) * k });
  // Schedule (s): the light falls 0–0.6; wall 0.4–1.2; robot 0.8–1.6; three passes 1.7–4.4
  // (each finishing a 22-unit strip, line by line, bottom to top or top to bottom); park 4.4–4.9.
  return (t, hoverPx) => {
    const draws = [];
    const front = easeOut(seg(t, 0, 0.6));
    const fin = [];
    let q = park;
    let contact = false;
    for (let i = 0; i < passes.length; i++) {
      const p = passes[i];
      if (t >= p.t1) fin.push([p.x - stripW / 2, p.x + stripW / 2, Math.min(p.from, p.to) - 12, Math.max(p.from, p.to) + 12]);
      else if (t >= p.t0) {
        const k = sstep(0, 1, seg(t, p.t0, p.t1));
        const y = p.from + (p.to - p.from) * k;
        q = ik(p.x, y);
        contact = true;
        fin.push([p.x - stripW / 2, p.x + stripW / 2, Math.min(p.from, y) - 12, Math.max(p.from, y) + 12]);
        break;
      } else if (t >= p.t0 - 0.15) {
        q = lerpQ(i ? ik(passes[i - 1].x, passes[i - 1].to, 10) : park, ik(p.x, p.from), sstep(0, 1, seg(t, p.t0 - 0.15, p.t0)));
        break;
      }
    }
    if (t >= 4.4) q = lerpQ(ik(passes[2].x, passes[2].to, 10), park, sstep(0, 1, seg(t, 4.4, 4.9)));
    let target = null;
    if (hoverPx) {
      const [wx, wy] = scrToWall(hoverPx.x, hoverPx.y);
      target = [clamp(wx, wl + 20, wr - 16), clamp(wy, 30, 180)];
      q = ik(target[0], target[1]);
      contact = true;
      fin.push([target[0] - stripW / 2, target[0] + stripW / 2, target[1] - 30, target[1] + 12]);
    }
    const wallR = easeOut(seg(t, 0.4, 1.2)) * W;
    const wc = project(vp, [(wl + wr) / 2, 100, wallZ], W, BAND_H);
    draws.push({ mesh: "wall", tone: 0.24, amb: 0.8, rough: true, fin, reveal: t < 1.2 ? { x: nearest(wc[0]), r: wallR, front: front * BAND_H } : null });
    const rk = easeOut(seg(t, 0.8, 1.6));
    if (rk > 0) {
      const tone = (v) => Math.min(1, v * 1.45) * rk;
      const lift = M4.T(0, (1 - rk) * 18, 0);
      const D = (mesh, m, v, amb = 0.4) => draws.push({ mesh, tone: tone(v), amb, m: M4.mul(lift, m) });
      // Base and wheels.
      D("unit", M4.mul(M4.T(base[0], 22, base[2]), S([70, 20, 46])), 0.5);
      for (const [dx, dz] of [[-24, 24], [24, 24], [-24, -24], [24, -24]]) D("wheel", M4.mul(M4.T(base[0] + dx, 9, base[2] + dz), S([9, 9, 8])), 0.3);
      // Turret, mast, shoulder.
      D("cylY", M4.mul(M4.T(base[0], 36, base[2]), S([16, 8, 16])), 0.62);
      D("unit", M4.mul(M4.T(base[0], 36 + (yS - 36) / 2, base[2]), M4.mul(M4.ry(-q.yaw), S([13, yS - 36, 13]))), 0.55);
      const P = pose(q);
      const link = (a, b, w, v) => {
        const { m } = beamM(a, b);
        D("unit", M4.mul(m, S([w, 1, w])), v);
      };
      link(P.sh, P.e, 11, 0.7);
      link(P.e, P.w, 9, 0.7);
      for (const j of [P.sh, P.e, P.w]) D("cylY", M4.mul(M4.T(...j), M4.mul(M4.rz(Math.PI / 2), S([7.5, 13, 7.5]))), 0.85);
      link(P.w, [P.tool[0], P.tool[1], P.tool[2] + PAD], 5, 0.8);
      D("unit", M4.mul(M4.T(P.tool[0], P.tool[1], P.tool[2] + PAD / 2), S([stripW, 26, PAD])), contact ? 0.95 : 0.8);
    }
    if (target) draws.push({ mesh: "target", tone: 1, amb: 1, m: M4.mul(M4.T(target[0] + 18, target[1] + 22, wallZ + 0.6), S([3, 3, 0.6])), accent: 0.5 });
    const alpha = 1 - seg(t, 1.5, 2.1);
    const labels = t > 1.6 || t === 99 ? [{ text: "Concept", x: W - 24, y: BAND_H - 16, align: "right" }] : [];
    return { vp, draws, labels, columns: { front, alpha }, light: [0.55, 0.7, 0.6] };
  };
}

const SCENES = { labs, studio, robotics };
const live = new Map();

/** Mounts (once) and draws every card's work at time t. hover: { labs: partKey, studio: nodeOrPanel, robotics: {x, y} } */
export async function mount({ t = 99, hover = {} } = {}) {
  for (const card of document.querySelectorAll("#arms a[data-arm]")) {
    const arm = card.dataset.arm;
    if (!live.has(arm)) {
      const band = new Band(card, arm);
      await programsReady(band.gl);
      live.set(arm, { band, scene: SCENES[arm](band) });
    }
  }
  await document.fonts.ready;
  for (const [arm, { band, scene }] of live) band.draw(scene(t, hover[arm] ?? null));
}
