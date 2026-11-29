// The works v6 prototype (prompt 12): shared kit, from v3's. Adds overlays: drawn after the
// engraving, straight into the canvas (the line figure is the hero's own bars, not an engraved form). NOT production code (docs/design/mourad-com/09-the-works.md).
// Meshes authored in code, the shared camera, and the band renderer: one canvas per card's works
// band, drawn into @mourad/render's MaskTarget and engraved by its LinesPass.
import { LinesPass, MaskTarget, M4, program, project, ray, clamp } from "./render/index.js";

export const BAND_H = 240;
export const DEG = Math.PI / 180;
export const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
export const easeOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3); // stands in for --ease-out
export const easeInOut = (x) => {
  x = clamp(x, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.trim().slice(i, i + 2), 16) / 255);

/** Critically damped follow, closed form (exact at any dt). ω sets the lag: a moving target is trailed by 2/ω s. */
export function crit(s, target, omega, dt) {
  const y = s.x - target, j = s.v + omega * y, e = Math.exp(-omega * dt);
  s.x = target + (y + j * dt) * e;
  s.v = (s.v - omega * j * dt) * e;
  return s.x;
}
export const cs = (x = 0) => ({ x, v: 0 });

export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};

/** A model matrix from an origin and a y axis (z hint keeps the roll stable). */
export function frame(o, yAxis, zHint = [0, 0, 1]) {
  const y = V.norm(yAxis);
  let x = V.cross(y, zHint);
  if (V.len(x) < 1e-4) x = V.cross(y, [1, 0, 0]);
  x = V.norm(x);
  const z = V.cross(x, y);
  return new Float32Array([...x, 0, ...y, 0, ...z, 0, ...o, 1]);
}
/** A model matrix from explicit axes. */
export const basis = (o, x, y, z) => new Float32Array([...x, 0, ...y, 0, ...z, 0, ...o, 1]);
export const S = (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
export const mul = (...ms) => ms.reduce((a, b) => M4.mul(a, b));

/* ---------- meshes ---------- */
export class Mesh {
  p = [];
  n = [];
  tri(a, b, c, na, nb, nc) {
    this.p.push(...a, ...b, ...c);
    this.n.push(...na, ...(nb ?? na), ...(nc ?? na));
  }
  quad(a, b, c, d, nrm) {
    this.tri(a, b, c, nrm);
    this.tri(a, c, d, nrm);
  }
  add(m, M) {
    for (let i = 0; i < m.p.length; i += 3) {
      const p = M ? M4.apply3(M, [m.p[i], m.p[i + 1], m.p[i + 2]]) : [m.p[i], m.p[i + 1], m.p[i + 2]];
      const n = M ? V.norm(M4.apply3(new Float32Array([...M.slice(0, 12), 0, 0, 0, 1]), [m.n[i], m.n[i + 1], m.n[i + 2]])) : [m.n[i], m.n[i + 1], m.n[i + 2]];
      this.p.push(...p);
      this.n.push(...n);
    }
    return this;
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
  /** A surface of revolution about y from a profile [[y, r], ...] (bottom to top), elliptic by sx, sz. */
  lathe(profile, { sx = 1, sz = 1, segs = 20 } = {}) {
    const ring = (i) => {
      const [y, r] = profile[i];
      const [ya, ra] = profile[Math.max(0, i - 1)], [yb, rb] = profile[Math.min(profile.length - 1, i + 1)];
      const dy = yb - ya, dr = rb - ra;
      return Array.from({ length: segs + 1 }, (_, k) => {
        const a = (k / segs) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const n = V.norm([(c * dy) / sx, -dr, (s * dy) / sz]);
        return { p: [c * r * sx, y, s * r * sz], n };
      });
    };
    let prev = ring(0);
    for (let i = 1; i < profile.length; i++) {
      const cur = ring(i);
      for (let k = 0; k < segs; k++) {
        const a = prev[k], b = prev[k + 1], c = cur[k + 1], d = cur[k];
        this.tri(a.p, d.p, c.p, a.n, d.n, c.n);
        this.tri(a.p, c.p, b.p, a.n, c.n, b.n);
      }
      prev = cur;
    }
    return this;
  }
  /** A capsule along +y from 0 to L, radius r0 at the foot and r1 at the head. */
  capsule(L, r0, r1, opts) {
    const P = [];
    for (let i = 0; i <= 5; i++) {
      const a = -Math.PI / 2 + (i / 5) * (Math.PI / 2);
      P.push([Math.sin(a) * r0, Math.cos(a) * r0]);
    }
    for (let i = 0; i <= 5; i++) {
      const a = (i / 5) * (Math.PI / 2);
      P.push([L + Math.sin(a) * r1, Math.cos(a) * r1]);
    }
    return this.lathe(P, opts);
  }
  /** An ellipsoid centred on the origin (radii rx, ry, rz). */
  ellipsoid(rx, ry, rz, segs = 18) {
    const P = [];
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI;
      P.push([Math.sin(a) * ry, Math.max(1e-3, Math.cos(a))]);
    }
    return this.lathe(P, { sx: rx, sz: rz, segs });
  }
  /** A cylinder along y, centred. */
  cyl(cx, cy, cz, r, h, segs = 20) {
    const m = new Mesh().lathe([[-h / 2, 0.001], [-h / 2, r], [h / 2, r], [h / 2, 0.001]], { segs });
    return this.add(m, M4.T(cx, cy, cz));
  }
  /** A rounded rectangle plate in XY (depth d along z, front at z = d/2), centred on (cx, cy, cz). */
  rrect(cx, cy, cz, w, h, r, d, segs = 5) {
    r = Math.min(r, w / 2, h / 2);
    const pts = [];
    const corners = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 90], [-w / 2 + r, -h / 2 + r, 180], [w / 2 - r, -h / 2 + r, 270]];
    for (const [x, y, a0] of corners)
      for (let i = 0; i <= segs; i++) {
        const a = (a0 + (i / segs) * 90) * DEG;
        pts.push([cx + x + Math.cos(a) * r, cy + y + Math.sin(a) * r]);
      }
    const zf = cz + d / 2, zb = cz - d / 2;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      this.tri([cx, cy, zf], [a[0], a[1], zf], [b[0], b[1], zf], [0, 0, 1]);
      this.tri([cx, cy, zb], [b[0], b[1], zb], [a[0], a[1], zb], [0, 0, -1]);
      const nx = b[1] - a[1], ny = -(b[0] - a[0]);
      const nl = Math.hypot(nx, ny) || 1;
      this.quad([a[0], a[1], zb], [b[0], b[1], zb], [b[0], b[1], zf], [a[0], a[1], zf], [nx / nl, ny / nl, 0]);
    }
    return this;
  }
}

/* ---------- camera ---------- */
/** The one camera every card uses: same lens, distance and angle, so the person is the same size everywhere. */
export const CAM = { el: 8 * DEG, yaw: -12 * DEG, dist: 568, fov: 22, y: 80 };
export function camera(W, H, { el = CAM.el, yaw = CAM.yaw, dist = CAM.dist, target = [0, CAM.y, 0], fov = CAM.fov } = {}) {
  const e = [target[0] + dist * Math.cos(el) * Math.sin(yaw), target[1] + dist * Math.sin(el), target[2] + dist * Math.cos(el) * Math.cos(yaw)];
  return { vp: M4.mul(M4.persp((fov * Math.PI) / 180, W / H, 10, 4000), M4.lookAt(e, target, [0, 1, 0])), eye: e };
}
/** Half the band's width in world units at depth 0 (the person's plane). */
export const halfWidth = (W, H = BAND_H) => (W / H) * CAM.dist * Math.tan((CAM.fov / 2) * DEG);

/* ---------- GL ---------- */
const VS = `#version 300 es
in vec3 aP; in vec3 aN; uniform mat4 uVP, uM; out vec3 vN; out vec3 vW; out vec3 vL;
void main(){ vec4 w=uM*vec4(aP,1.); vW=w.xyz; vL=aP; vN=mat3(uM)*aN; gl_Position=uVP*w; }`;
const FS = `#version 300 es
precision highp float; in vec3 vN; in vec3 vW; in vec3 vL; out vec4 o;
uniform float uTone, uAmb, uAccent, uRim, uWeight, uRough, uGrowY, uPeriod; uniform vec3 uL, uEye; uniform vec4 uReveal; uniform vec2 uView;
uniform int uClipOn; uniform mat4 uClipInv; uniform vec4 uClip;
uniform vec4 uFin[16]; uniform int uFinN;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
uniform float uRoughOff;
float tn(vec2 p, float per){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); float P=max(1.,floor(per+0.5)); vec2 i1=i+1.; vec2 a=vec2(mod(i.x,P),i.y), b=vec2(mod(i1.x,P),i.y), c=vec2(mod(i.x,P),i1.y), d=vec2(mod(i1.x,P),i1.y); return mix(mix(h(a),h(b),f.x),mix(h(c),h(d),f.x),f.y); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
void main(){
  if(uGrowY>-1e4 && vL.y>uGrowY) discard;
  if(uClipOn==1){ vec4 c=uClipInv*vec4(vW,1.); if(c.x<uClip.x||c.y<uClip.y||c.x>uClip.z||c.y>uClip.w) discard; }
  vec2 fc=gl_FragCoord.xy; float yTop=uView.y-fc.y;
  if(uReveal.w>0. && (abs(fc.x-uReveal.x)>uReveal.y || yTop>uReveal.z)) discard;
  vec3 N=normalize(vN);
  float lam=max(dot(N,normalize(uL)),0.);
  float t=uTone*(uAmb+(1.-uAmb)*lam);
  if(uRim>0.){ float r=1.-abs(dot(N,normalize(uEye-vW))); t+=uRim*pow(r,2.2); }
  if(uRough>0.){ bool fin=false; for(int i=0;i<16;i++){ if(i>=uFinN) break; vec4 f=uFin[i]; if(vW.x>f.x&&vW.x<f.y&&vW.y>f.z&&vW.y<f.w) fin=true; }
    // Rough plaster: low-frequency patches (prompt 08), not pixel noise.
    if(!fin){ vec2 q=vW.xy; q.x=mod(q.x-uRoughOff,uPeriod); float col=floor(q.x/2.5); float off=h(vec2(col,3.1)); if(fract(q.y/9.+off)<0.3) discard; t*=0.85; } else t*=2.0; }
  o=vec4(clamp(t,0.,1.),uWeight,uAccent,1.); }`;
const FS_COL = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform vec2 uView; uniform float uFront, uAlpha, uDpr; uniform vec4 uCol[5]; uniform int uN;
void main(){ vec2 fc=gl_FragCoord.xy; float yTop=uView.y-fc.y; bool inCol=false;
  for(int i=0;i<5;i++){ if(i>=uN) break; if(fc.x>=uCol[i].x&&fc.x<=uCol[i].y) inCol=true; }
  if(!inCol||yTop>uFront) discard;
  float head=smoothstep(uFront-36.*uDpr,uFront,yTop); float t=(0.28+0.5*head)*uAlpha; if(t<0.01) discard;
  o=vec4(t,0.5,0.,1.); }`;
const VS_TRI = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=p*0.5+0.5; gl_Position=vec4(p,0.,1.); }`;

const STEMS = [
  [3.93, 4.24], [12.12, 15.21], [22.98, 25.09], [31.36, 33.38], [43.35, 45.38],
  [51.6, 53.59], [63.65, 65.43], [72.93, 75.0], [81.7, 83.99], [93.73, 95.77],
];

export class Band {
  constructor(card, arm) {
    this.card = card;
    this.arm = arm;
    this.band = card.querySelector("[data-works-band]");
    card.style.setProperty("--band-h", `${BAND_H}px`);
    this.band.style.position = "relative";
    this.canvas = document.createElement("canvas");
    this.canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none";
    this.band.append(this.canvas);
    this.labels = document.createElement("span");
    this.labels.style.cssText = "position:absolute;inset:0;pointer-events:none";
    this.band.append(this.labels);
    const gl = this.canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true });
    this.gl = gl;
    this.prog = program(gl, VS, FS, ["aP", "aN"]);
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
    this.fin = new Float32Array(64);
  }
  get W() {
    return this.band.clientWidth;
  }
  upload(key, mesh) {
    if (this.meshes.has(key)) return key;
    const gl = this.gl;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const put = (data, loc) => {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    };
    put(mesh.p, 0);
    put(mesh.n, 1);
    gl.bindVertexArray(null);
    this.meshes.set(key, { vao, count: mesh.p.length / 3 });
    return key;
  }
  /** The stem columns that cross this band, in band CSS px. */
  stems() {
    const wm = document.querySelector("[data-wordmark]").getBoundingClientRect();
    const r = this.band.getBoundingClientRect();
    return STEMS.map(([a, b]) => [wm.left + (a / 100) * wm.width - r.left, wm.left + (b / 100) * wm.width - r.left])
      .filter(([a, b]) => b > 0 && a < r.width)
      .map(([a, b]) => [Math.max(0, a), Math.min(r.width, b)]);
  }
  nearestStem(x) {
    return this.stems().reduce((b, s) => (Math.abs((s[0] + s[1]) / 2 - x) < Math.abs(b - x) ? (s[0] + s[1]) / 2 : b), this.W / 2);
  }
  /** Band CSS px → the world point on the plane z = zPlane. */
  toPlane(vp, x, y, zPlane) {
    const [A, B] = ray(vp, x, y, this.W, BAND_H);
    const k = (zPlane - A[2]) / (B[2] - A[2]);
    return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, zPlane];
  }
  toScreen(vp, p) {
    const [x, y] = project(vp, p, this.W, BAND_H);
    return [x, y];
  }
  draw(frame) {
    const gl = this.gl;
    const dpr = Math.min(3, devicePixelRatio || 1);
    const W = this.W, H = BAND_H;
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }
    this.mask.ensure(cw, ch);
    this.mask.begin();
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    const view = [cw, ch];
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
    const u = this.prog.u;
    gl.useProgram(this.prog.p);
    gl.uniformMatrix4fv(u.uVP, false, frame.vp);
    gl.uniform2fv(u.uView, view);
    gl.uniform3fv(u.uL, frame.light ?? [0.35, 0.8, 0.6]);
    gl.uniform3fv(u.uEye, frame.eye);
    for (const d of frame.draws) {
      if (d.custom) {
        d.custom(gl, { vp: frame.vp, view, dpr, reveal: d.reveal ?? frame.reveal });
        gl.useProgram(this.prog.p);
        continue;
      }
      const mesh = this.meshes.get(d.mesh);
      if (!mesh || !(d.tone > 0.003)) continue;
      gl.uniformMatrix4fv(u.uM, false, d.m ?? M4.T(0, 0, 0));
      gl.uniform1f(u.uTone, d.tone);
      gl.uniform1f(u.uAmb, d.amb ?? 0.5);
      gl.uniform1f(u.uAccent, d.accent ?? 0);
      gl.uniform1f(u.uRim, d.rim ?? 0);
      gl.uniform1f(u.uWeight, d.weight ?? 0.5);
      gl.uniform1f(u.uGrowY, d.growY ?? -1e5);
      gl.uniform1f(u.uRough, d.rough ? 1 : 0);
      gl.uniform1i(u.uClipOn, d.clip ? 1 : 0);
      if (d.clip) {
        gl.uniformMatrix4fv(u.uClipInv, false, d.clip.inv);
        gl.uniform4fv(u.uClip, d.clip.rect);
      }
      if (d.rough) {
        gl.uniform1f(u.uPeriod, d.period ?? 1e4);
        gl.uniform1f(u.uRoughOff, d.roughOff ?? 0);
      }
      if (d.rough) {
        this.fin.fill(0);
        (d.fin ?? []).slice(0, 16).forEach((f, i) => this.fin.set(f, i * 4));
        gl.uniform4fv(u.uFin, this.fin);
        gl.uniform1i(u.uFinN, Math.min(16, (d.fin ?? []).length));
      }
      const rv = d.reveal ?? frame.reveal;
      gl.uniform4fv(u.uReveal, rv ? [rv.x * dpr, rv.r * dpr, rv.front * dpr, 1] : [0, 0, 0, 0]);
      gl.bindVertexArray(mesh.vao);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    gl.bindVertexArray(null);
    const css = getComputedStyle(this.card);
    const period = parseFloat(css.getPropertyValue("--bar-period")) || 4;
    const accent = hexRgb(css.getPropertyValue(`--${this.arm}`));
    const ramp = new Float32Array(15);
    for (let i = 0; i < 5; i++) ramp.set(accent, i * 3);
    this.lines.draw(this.mask, this.canvas, {
      spacing: Math.max(2, Math.round(period * dpr)),
      bloom: 0.18,
      bloomLod: 3,
      origin: 0,
      maxWidth: 0.25,
      weight: true,
      ink: hexRgb(css.getPropertyValue("--paper")),
      bg: hexRgb(css.getPropertyValue("--bg-1")),
      ramp,
    });
    if (frame.overlays?.length) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const ink = hexRgb(css.getPropertyValue("--paper"));
      const bg = hexRgb(css.getPropertyValue("--bg-1"));
      for (const ov of frame.overlays) ov(gl, { dpr, spacing: Math.max(2, Math.round(period * dpr)), ink, accent, bg, cw, ch, W, H });
      gl.disable(gl.BLEND);
    }
    this.labels.textContent = "";
    for (const l of frame.labels ?? []) {
      const s = document.createElement("span");
      s.textContent = l.text;
      const x = clamp(l.x, 8, W - 8), y = clamp(l.y, 18, H - 6);
      const tx = l.align === "right" ? "-100%" : l.align === "left" ? "0" : "-50%";
      s.style.cssText = `position:absolute;left:${x}px;top:${y}px;transform:translate(${tx},-100%);font:400 11px/1 var(--mono);color:var(--ink-soft);white-space:nowrap;opacity:${l.alpha ?? 1}`;
      this.labels.append(s);
    }
  }
}
