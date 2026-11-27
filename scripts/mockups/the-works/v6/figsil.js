// The person, v6 (prompt 12): v5's stencil, upper body only, cut at the waist.
// v5 (prompt 11): a crisp, flat silhouette, like a pictogram or a stencil. Head,
// shoulders, torso and limbs are one clean shape with a sharp edge: no outline, no inner detail,
// no shading, no visible joints, no face, mitten ends. The abstraction is in the fill, not the edge.
// The shape is filled with dense, even vertical lines: the hero's own line, packed at twice the
// scene's density (a line every half period), at one tone, a step below the work.
// The shape is a union of capsules (a signed distance field) from authored 2D poses, evaluated per
// pixel in screen space and drawn after the engraving. Edges are anti-aliased over one device
// pixel and never move except with the pose. Props in front of the person (a chair back, a tablet)
// are cut out of it, so they read in front.
import { program, project, clamp } from "./render/index.js";
import { DEG } from "./kit.js";

const MAXC = 20, MAXQ = 2;

/* ---------- poses ---------- */
const L = { torso: 48, neck: 6, upper: 28, fore: 25, mitten: 5, thigh: 44, shin: 43 };
const dir = (a) => [Math.sin(a), -Math.cos(a)]; // from straight down, + forward
const add = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l];

export function ik2(s, t, a, b, bendBack = true) {
  const dx = t[0] - s[0], dy = t[1] - s[1];
  const d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + 0.5, a + b - 0.2);
  const base = Math.atan2(dx, -dy);
  const A = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  const up = bendBack ? base - A : base + A;
  const e = add(s, dir(up), a);
  return { up, lo: Math.atan2(t[0] - e[0], -(t[1] - e[1])) };
}

/**
 * Side view (Studio, Robotics), facing +x. Pose: pelvis x/y, lean, head (tilt, + forward), arm
 * angles aN/eN/aF/eF or hand targets handN/handF (wrists, local cm), legs hN/kN/hF/kF. Degrees.
 */
export function side(p) {
  const P = [p.x ?? 0, p.y ?? 95];
  const lean = (p.lean ?? 0) * DEG;
  const u = [Math.sin(lean), Math.cos(lean)];
  const S = add(P, u, L.torso);
  const N = add(P, u, L.torso + 4);
  const hd = lean + (p.head ?? 0) * DEG;
  const H = add(N, [Math.sin(hd), Math.cos(hd)], 15);
  const arm = (k) => {
    let up = (p[`a${k}`] ?? 4) * DEG, lo = up + (p[`e${k}`] ?? 8) * DEG;
    const T = p[`hand${k}`];
    if (T) ({ up, lo } = ik2(S, T, L.upper, L.fore));
    const E = add(S, dir(up), L.upper), W = add(E, dir(lo), L.fore);
    return { E, W, M: add(W, dir(lo), L.mitten) };
  };
  const leg = (k, d) => {
    const up = (p[`h${k}`] ?? d) * DEG, lo = up - (p[`k${k}`] ?? 2) * DEG;
    const K = add(P, dir(up), L.thigh), A = add(K, dir(lo), L.shin);
    return { K, A, T: [A[0] + 11, Math.max(3, A[1] - 3)] };
  };
  const J = { P, S, N, H, n: arm("N"), f: arm("F"), ln: leg("N", 4), lf: leg("F", -4) };
  const c = [];
  const C = (a, b, ra, rb) => c.push([a[0], a[1], b[0], b[1], ra, rb]);
  const un = u;
  C(p.upper ? add(P, un, -30) : P, add(P, un, 26), p.upper ? 13.5 : 14, 13); // the waist (cut below the frame when upper)
  C(add(P, un, 22), add(P, un, L.torso - 4), 13.5, 12.5); // chest
  C(add(P, un, L.torso - 4), N, 11, 5.5); // into the neck
  C(N, H, 5.5, 5.5);
  C(H, H, 10.5, 10.5); // the head: a clean circle
  for (const a of [J.f, J.n]) {
    C(J.S, a.E, 5.6, 4.8);
    C(a.E, a.W, 4.8, 4.0);
    C(a.W, a.M, 4.8, 4.6); // the mitten
  }
  if (!p.upper)
    for (const l of [J.lf, J.ln]) {
      C(P, l.K, 9, 7);
      C(l.K, l.A, 6.8, 5);
      C(l.A, l.T, 4.6, 4);
    }
  return { caps: c, J };
}

/**
 * Back view (Labs: seated, back to us). Local cm, x right on screen, y up from the floor under the
 * seat. Pose: x, lean (+ toward the right), drop (cm), armR: wrist target or null (resting), lift.
 */
export function back(p) {
  const lean = (p.lean ?? 0) * DEG;
  const u = [Math.sin(lean), Math.cos(lean)], q = [Math.cos(lean), -Math.sin(lean)];
  const P = [p.x ?? 0, 60 - (p.drop ?? 0)];
  const C0 = add(P, u, 48); // the shoulder line's centre
  const SL = add(add(C0, q, -17), u, -4), SR = add(add(C0, q, 17), u, -4);
  const N = add(C0, u, 4), H = add(C0, u, 19);
  const c = [];
  const C = (a, b, ra, rb) => c.push([a[0], a[1], b[0], b[1], ra, rb]);
  C(add(P, u, 4), add(P, u, 34), 13.5, 16.5); // the back, wider toward the shoulders
  C(add(add(C0, q, -12), u, -6), add(add(C0, q, 12), u, -6), 8, 8); // the shoulder line, rounded
  C(N, H, 5.5, 5.5);
  C(H, H, 10.5, 10.5); // the head
  const arm = (S, T, side) => {
    const { up, lo } = ik2(S, T, L.upper, L.fore, side > 0);
    const E = add(S, dir(up), L.upper), W = add(E, dir(lo), L.fore);
    C(S, E, 5.6, 4.8);
    C(E, W, 4.8, 4.0);
    C(W, add(W, dir(lo), L.mitten), 4.8, 4.6);
  };
  arm(SR, p.armR ?? [SR[0] + 1, SR[1] - 44], 1);
  arm(SL, p.armL ?? [SL[0] - 1, SL[1] - 44], -1);
  return { caps: c };
}

const ease = (x) => {
  x = clamp(x, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
/** Interpolates two poses (numbers and 2D targets), eased. Both poses must name the same targets. */
export function mix(a, b, k) {
  const e = ease(k), o = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const va = a[key], vb = b[key];
    if (Array.isArray(va) && Array.isArray(vb)) o[key] = [va[0] + (vb[0] - va[0]) * e, va[1] + (vb[1] - va[1]) * e];
    else if (typeof va === "number" || typeof vb === "number") o[key] = (va ?? 0) + ((vb ?? 0) - (va ?? 0)) * e;
    else o[key] = e < 0.5 ? va : vb;
  }
  return o;
}
export function sample(keys, t) {
  if (t <= keys[0][0]) return { ...keys[0][1] };
  for (let i = 0; i + 1 < keys.length; i++) if (t < keys[i + 1][0]) return mix(keys[i][1], keys[i + 1][1], (t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]));
  return { ...keys[keys.length - 1][1] };
}
/** A slow breath and weight shift (periodic in the loop): the shape changes, never its edge quality. */
export function alive(p, t, loop) {
  const n = Math.max(1, Math.round(loop / 4.5));
  const b = Math.sin((2 * Math.PI * t * n) / loop);
  return { ...p, lean: (p.lean ?? 0) + b * 0.5, head: (p.head ?? 0) + b * 0.6 };
}

/* ---------- drawing ---------- */
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; out vec4 o;
uniform vec2 uAnchor; uniform float uScale, uP, uHW, uTone, uCutY; uniform int uSolid;
uniform vec4 uA[${MAXC}]; uniform vec2 uR[${MAXC}]; uniform int uN; uniform vec3 uInk, uBg;
uniform vec2 uQ[${MAXQ * 4}]; uniform int uNQ;
float cap(vec2 p, vec2 a, vec2 b, float ra, float rb){
  vec2 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-4),0.,1.);
  return length(pa-ba*h)-mix(ra,rb,h); }
float smin(float a, float b, float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*0.25; }
float cross2(vec2 a, vec2 b){ return a.x*b.y-a.y*b.x; }
bool inQuad(vec2 p, int i){
  vec2 a=uQ[i*4], b=uQ[i*4+1], c=uQ[i*4+2], d=uQ[i*4+3];
  float s1=cross2(b-a,p-a), s2=cross2(c-b,p-b), s3=cross2(d-c,p-c), s4=cross2(a-d,p-d);
  return (s1>=0.&&s2>=0.&&s3>=0.&&s4>=0.)||(s1<=0.&&s2<=0.&&s3<=0.&&s4<=0.); }
void main(){
  vec2 fc=gl_FragCoord.xy;
  if(fc.y<uCutY) discard; // cut at the waist: the band's foot, or the bench's edge
  for(int i=0;i<${MAXQ};i++){ if(i>=uNQ) break; if(inQuad(fc,i)) discard; }
  vec2 l=(fc-uAnchor)/uScale;
  float d=1e4;
  for(int i=0;i<${MAXC};i++){ if(i>=uN) break; d=smin(d,cap(l,uA[i].xy,uA[i].zw,uR[i].x,uR[i].y),2.5); }
  float cover=clamp(0.5-d*uScale,0.,1.); // a sharp edge, anti-aliased over one device pixel
  if(cover<=0.) discard;
  if(uSolid==1){ o=vec4(uInk*cover,cover); return; }
  float h=uP*0.5; float dx=abs(fract(fc.x/h)-0.5)*h; float I=clamp(uHW-dx+0.5,0.,1.)*uTone; // a line every half period
  // Opaque: between its lines the figure is the card's ground, so nothing behind shows through.
  o=vec4((uBg*(1.-I)+uInk*I)*cover,cover); }`;

const progs = new WeakMap();
function prog(gl) {
  if (!progs.has(gl)) {
    const p = program(gl, VS, FS, ["p"]);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    progs.set(gl, { p, vao });
  }
  return progs.get(gl);
}

/** Global look switches for the tests (prompt 11): "solid" = plain white silhouette, alone. */
export const LOOK = { solid: false, alone: false };

/**
 * The overlay for a silhouette. anchor: the world point under the figure (its plane faces the
 * camera at that depth). cutouts: world-space quads (4 points each) drawn in front of the figure.
 * tone 0.62: readable on the ground, a step below the work.
 */
export function silDraw(caps, { anchor, vp, W, H = 240, tone = 0.62, cutouts = [], screen = null, cutY = null }) {
  // screen: { x, y, s } puts the figure's local origin at band px (x, y) at s px per cm (v6: framed in screen terms).
  let ax, ay, pxPerCm;
  if (screen) ({ x: ax, y: ay, s: pxPerCm } = screen);
  else {
    [ax, ay] = project(vp, anchor, W, H);
    const [, uy] = project(vp, [anchor[0], anchor[1] + 100, anchor[2]], W, H);
    pxPerCm = (ay - uy) / 100;
  }
  const quads = cutouts.slice(0, MAXQ).map((q) => q.map((w) => project(vp, w, W, H)));
  return (gl, { dpr, spacing, ink, bg, ch }) => {
    const { p, vao } = prog(gl);
    gl.useProgram(p.p);
    const u = p.u;
    gl.uniform2f(u.uAnchor, ax * dpr, ch - ay * dpr);
    gl.uniform1f(u.uScale, pxPerCm * dpr);
    gl.uniform1f(u.uP, spacing);
    gl.uniform1f(u.uHW, spacing * 0.14); // each line ≈ 0.28 of a period wide; two per period
    gl.uniform1f(u.uTone, LOOK.solid ? 1 : tone);
    gl.uniform1f(u.uCutY, cutY === null ? -1 : ch - cutY * dpr);
    gl.uniform1i(u.uSolid, LOOK.solid ? 1 : 0);
    const A = new Float32Array(MAXC * 4), R = new Float32Array(MAXC * 2);
    caps.slice(0, MAXC).forEach((c, i) => {
      A.set([c[0], c[1], c[2], c[3]], i * 4);
      R.set([c[4], c[5]], i * 2);
    });
    gl.uniform4fv(u.uA, A);
    gl.uniform2fv(u.uR, R);
    gl.uniform1i(u.uN, Math.min(MAXC, caps.length));
    const Q = new Float32Array(MAXQ * 8);
    quads.forEach((q, i) => q.forEach(([x, y], j) => Q.set([x * dpr, ch - y * dpr], (i * 4 + j) * 2)));
    gl.uniform2fv(u.uQ, Q);
    gl.uniform1i(u.uNQ, LOOK.alone ? 0 : quads.length);
    gl.uniform3fv(u.uInk, ink);
    gl.uniform3fv(u.uBg, bg);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  };
}

/** A world point in the figure's local cm (for a hand that reaches a prop). */
export function toLocal(vp, W, H, anchor, world) {
  const [ax, ay] = project(vp, anchor, W, H);
  const [, uy] = project(vp, [anchor[0], anchor[1] + 100, anchor[2]], W, H);
  const s = (ay - uy) / 100;
  const [wx, wy] = project(vp, world, W, H);
  return [(wx - ax) / s, (ay - wy) / s];
}
