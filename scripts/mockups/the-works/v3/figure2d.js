// The person, v3 (prompt 09): a vague human presence. One soft, continuous 2D silhouette, a
// smooth union of tapered capsules evaluated per pixel (a signed distance field) on a plane in the
// scene, filled by the same striation lines and softer at its edge. The union's blend radius (k)
// is larger than any joint, so no joint, segment or anatomy shows: a gesture is the whole shape
// changing. Poses are authored as a few angles (and, where a hand must touch a prop, a hand target
// solved by two-bone IK in 2D); in-betweens are eased interpolations of those angles.
import { M4, clamp, program } from "./render/index.js";
import { DEG } from "./kit.js";

const L = { torso: 48, neck: 5, head: 13, upper: 28, fore: 25, mitten: 5, thigh: 44, shin: 43 };
const MAXC = 16;

const VS = `#version 300 es
in vec2 aP; uniform mat4 uVP, uM; uniform vec4 uBox; out vec2 vL;
void main(){ vec2 l=mix(uBox.xy,uBox.zw,aP); vL=l; gl_Position=uVP*(uM*vec4(l,0.,1.)); }`;
const FS = `#version 300 es
precision highp float; in vec2 vL; out vec4 o;
uniform vec4 uA[${MAXC}]; uniform vec2 uR[${MAXC}]; uniform int uN; uniform float uK, uTone, uSoft, uAlpha, uGap;
uniform vec4 uReveal; uniform vec2 uView; uniform int uLegs;
float cap(vec2 p, vec2 a, vec2 b, float ra, float rb){
  vec2 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-4),0.,1.);
  return length(pa-ba*h)-mix(ra,rb,h); }
float smin(float a, float b, float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*0.25; }
void main(){
  vec2 fc=gl_FragCoord.xy; float yTop=uView.y-fc.y;
  if(uReveal.w>0. && (abs(fc.x-uReveal.x)>uReveal.y || yTop>uReveal.z)) discard;
  float d=1e4, g=1e4;
  for(int i=0;i<${MAXC};i++){ if(i>=uN) break; float c=cap(vL,uA[i].xy,uA[i].zw,uR[i].x,uR[i].y); if(i>=uLegs) g=smin(g,c,4.5); else d=smin(d,c,uK); }
  d=smin(d,g,uK*0.6);
  if(d>uGap) discard;
  if(d>0.){ o=vec4(0.,0.5,0.,0.); return; } // the knockout: no coverage (the card's ground shows), depth still written
  // Softer at the contour: the tone rises over uSoft cm inside the edge.
  float t=uTone*smoothstep(0.,uSoft,-d)*uAlpha;
  o=vec4(t,0.5,0.,1.); }`;

let shared = new WeakMap();
function prog(gl) {
  if (!shared.has(gl)) {
    const p = program(gl, VS, FS, ["aP"]);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    shared.set(gl, { p, vao });
  }
  return shared.get(gl);
}

const dir = (a) => [Math.sin(a), -Math.cos(a)]; // an angle from straight down, + is forward
const add = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l];

/** Two-bone IK in 2D: angles (from down, + forward) for a limb from s to target t, the bend below the line. */
export function ik2(s, t, a, b, bendBack = false) {
  const dx = t[0] - s[0], dy = t[1] - s[1];
  const d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + 0.5, a + b - 0.2);
  const base = Math.atan2(dx, -dy);
  const cosA = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
  const A = Math.acos(cosA);
  const up = bendBack ? base - A : base + A;
  const e = add(s, dir(up), a);
  return { up, lo: Math.atan2(t[0] - e[0], -(t[1] - e[1])) };
}

/** A pose: pelvis (x, y), lean (forward +), head tilt, arm and leg angles; or hand targets. All degrees. */
export const POSES = {};

/** Joint positions for a pose (local cm, x forward, y up), solving any hand targets. */
export function joints(p) {
  const P = [p.x ?? 0, p.y ?? 95];
  const lean = (p.lean ?? 0) * DEG;
  const u = [Math.sin(lean), Math.cos(lean)];
  const S = add(P, u, L.torso);
  const N = add(P, u, L.torso + L.neck);
  const hd = lean + (p.head ?? 0) * DEG;
  const H = add(N, [Math.sin(hd), Math.cos(hd)], L.head);
  const arm = (k) => {
    let up = (p[`a${k}`] ?? 4) * DEG, lo = up + (p[`e${k}`] ?? 8) * DEG;
    const T = p[`hand${k}`];
    if (T) ({ up, lo } = ik2(S, T, L.upper, L.fore, true));
    const E = add(S, dir(up), L.upper);
    const W = add(E, dir(lo), L.fore);
    return { E, W, M: add(W, dir(lo), L.mitten) };
  };
  const leg = (k) => {
    const up = (p[`h${k}`] ?? (k === "N" ? 5 : -5)) * DEG, lo = up - (p[`k${k}`] ?? 2) * DEG;
    const K = add(P, dir(up), L.thigh);
    const A = add(K, dir(lo), L.shin);
    return { K, A, T: [A[0] + 13, Math.max(2, A[1] - 4)] };
  };
  return { P, S, N, H, n: arm("N"), f: arm("F"), ln: leg("N"), lf: leg("F") };
}

/** The silhouette as capsules [ax, ay, bx, by, ra, rb]. Breathing and weight shift are applied by the caller via the pose. */
export function capsules(J) {
  const c = [];
  const C = (a, b, ra, rb) => c.push([a[0], a[1], b[0], b[1], ra, rb]);
  const up = [J.N[0] - J.P[0], J.N[1] - J.P[1]];
  const ul = Math.hypot(up[0], up[1]);
  const un = [up[0] / ul, up[1] / ul];
  C(J.P, add(J.P, un, L.torso * 0.55), 13.5, 12.5); // hips and belly
  C(add(J.P, un, L.torso * 0.5), add(J.P, un, L.torso - 3), 12.5, 11.5); // chest
  C(J.N, J.H, 5.2, 9.6); // neck into the head: one soft oval, no face
  C(add(J.H, un, 1.5), add(J.H, un, 3), 10, 9.4);
  for (const a of [J.f, J.n]) {
    C(J.S, a.E, 5.2, 4.6);
    C(a.E, a.W, 4.4, 3.8);
    C(a.W, a.M, 4.6, 4.2); // the mitten
  }
  for (const l of [J.lf, J.ln]) {
    C(J.P, l.K, 8.6, 6.6);
    C(l.K, l.A, 6.2, 4.6);
    C(l.A, l.T, 4.4, 3.6);
  }
  return c;
}

const ease = (x) => {
  x = clamp(x, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
/** Interpolates two poses (numbers and hand targets), eased. */
export function mix(a, b, k) {
  const e = ease(k);
  const o = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const va = a[key], vb = b[key];
    if (Array.isArray(va) || Array.isArray(vb)) {
      // A hand target on one side only: blend through the other's joint position.
      const A = va ?? null, B = vb ?? null;
      if (A && B) o[key] = [A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e];
      else o[key] = A ?? B; // resolved by resolveHands
      o[`${key}_w`] = A && B ? 1 : A ? 1 - e : e;
    } else o[key] = (va ?? defaults[key] ?? 0) + ((vb ?? defaults[key] ?? 0) - (va ?? defaults[key] ?? 0)) * e;
  }
  return o;
}
const defaults = { x: 0, y: 95, lean: 0, head: 0, aN: 4, eN: 8, aF: 4, eF: 8, hN: 5, kN: 2, hF: -5, kF: 2 };

/** Joints for a blended pose, where a hand target present on one side fades into the angle pose. */
export function solve(p) {
  const J = joints({ ...p, handN: null, handF: null });
  for (const k of ["N", "F"]) {
    const T = p[`hand${k}`];
    if (!T) continue;
    const w = p[`hand${k}_w`] ?? 1;
    const Jt = joints({ ...p, [`hand${k}`]: T });
    const a = k === "N" ? "n" : "f";
    const free = J[a];
    const lerp2 = (x, y) => [x[0] + (y[0] - x[0]) * w, x[1] + (y[1] - x[1]) * w];
    J[a] = { E: lerp2(free.E, Jt[a].E), W: lerp2(free.W, Jt[a].W), M: lerp2(free.M, Jt[a].M) };
  }
  return J;
}

/** Plays a timeline of [time, pose] keys at time t (looping keys: last pose should equal the first). */
export function sample(keys, t) {
  if (t <= keys[0][0]) return { ...keys[0][1] };
  for (let i = 0; i + 1 < keys.length; i++) {
    const [ta, a] = keys[i], [tb, b] = keys[i + 1];
    if (t < tb) return mix(a, b, (t - ta) / (tb - ta));
  }
  return { ...keys[keys.length - 1][1] };
}

/** Small idle life on top of any pose: breathing (4.2 s) and a slow weight shift (7 s). Periodic in the loop. */
export function alive(p, t, loop) {
  const br = Math.sin((2 * Math.PI * t) / (loop / Math.round(loop / 4.2)));
  const ws = Math.sin((2 * Math.PI * t) / loop);
  return { ...p, lean: (p.lean ?? 0) + br * 0.6, x: (p.x ?? 0) + ws * 0.8, head: (p.head ?? 0) + br * 0.8 };
}

/**
 * The draw for the silhouette at world origin `o` (the figure's plane, facing the camera), facing
 * +x (or −x with flip). tone ≈ 0.4: a little lower than the work.
 */
export function figureDraw(J, { o, flip = false, tone = 0.42, soft = 3.5, k = 9, gap = 4, alpha = 1, reveal = null }) {
  const caps = capsules(J);
  const A = new Float32Array(MAXC * 4), R = new Float32Array(MAXC * 2);
  caps.forEach((c, i) => {
    A.set([c[0], c[1], c[2], c[3]], i * 4);
    R.set([c[4], c[5]], i * 2);
  });
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const c of caps) {
    x0 = Math.min(x0, c[0] - c[4], c[2] - c[5]);
    x1 = Math.max(x1, c[0] + c[4], c[2] + c[5]);
    y0 = Math.min(y0, c[1] - c[4], c[3] - c[5]);
    y1 = Math.max(y1, c[1] + c[4], c[3] + c[5]);
  }
  const box = [x0 - k - gap, y0 - k - gap, x1 + k + gap, y1 + k + gap];
  const M = M4.mul(M4.T(o[0], o[1], o[2]), flip ? new Float32Array([-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) : M4.T(0, 0, 0));
  return {
    reveal,
    custom(gl, { vp, view, dpr, reveal }) {
      const { p, vao } = prog(gl);
      gl.useProgram(p.p);
      const u = p.u;
      gl.uniformMatrix4fv(u.uVP, false, vp);
      gl.uniformMatrix4fv(u.uM, false, M);
      gl.uniform4fv(u.uBox, box);
      gl.uniform4fv(u.uA, A);
      gl.uniform2fv(u.uR, R);
      gl.uniform1i(u.uN, caps.length);
      gl.uniform1i(u.uLegs, caps.length - 6);
      gl.uniform1f(u.uK, k);
      gl.uniform1f(u.uTone, tone);
      gl.uniform1f(u.uSoft, soft);
      gl.uniform1f(u.uAlpha, alpha);
      gl.uniform1f(u.uGap, gap);
      gl.uniform2fv(u.uView, view);
      gl.uniform4fv(u.uReveal, reveal ? [reveal.x * dpr, reveal.r * dpr, reveal.front * dpr, 1] : [0, 0, 0, 0]);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.bindVertexArray(null);
    },
  };
}
