// The person, v4 (prompt 10): made only of the hero's own vertical bars, the same line (2 px of a
// 4 px period at 1x), period and ink as the light falling from the MOURAD letters. Nothing else:
// no outline, no shading, no 3D form, no head shape, no feet.
//
// The person exists only as a region where the bars crowd together, brighten and run longer:
//   - A soft density field D (a sum of a few rotated Gaussian masses, in the figure's own cm) is
//     read at each line column's centre. A bar is drawn down that column wherever D passes the
//     column's own threshold, so bars run longer where the field is dense and thin out and shorten
//     toward the edges; the thresholds drift slowly, so the edges are never a hard silhouette.
//   - In the dense core, extra bars appear at the half-period: the lines crowd together.
//   - The field fades toward the top and the floor.
//   - An arm is a few bars leaning out from the cluster toward the work, stretching and drawing
//     back; a gesture is those bars and the masses moving. Everything is interpolated slowly.
// It is drawn after the engraving, straight into the canvas, a little dimmer than the work.
import { program, project, clamp } from "./render/index.js";

const MB = 8, MS = 16;
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; out vec4 o;
uniform vec2 uAnchor; uniform float uScale, uP, uLine, uTime, uTone, uTop0, uTop1, uFloor0, uFloor1;
uniform vec4 uB[${MB}]; uniform vec2 uB2[${MB}]; uniform int uNB;
uniform vec4 uS[${MS}]; uniform float uSI[${MS}]; uniform int uNS; uniform vec3 uInk;
float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
float n1(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
float field(vec2 l){
  float d=0.;
  for(int i=0;i<${MB};i++){ if(i>=uNB) break; vec4 b=uB[i]; float c=cos(uB2[i].x), s=sin(uB2[i].x);
    vec2 q=l-b.xy; q=vec2(c*q.x+s*q.y, -s*q.x+c*q.y); q/=b.zw; d+=uB2[i].y*exp(-dot(q,q)); }
  float env=smoothstep(uFloor0,uFloor1,l.y)*(1.-smoothstep(uTop0,uTop1,l.y));
  return clamp(d,0.,1.3)*env; }
float bar(float px, float center, float y, float k, float lift, float wMax){
  // a bar down this column where the field passes the column's (slowly drifting) threshold
  vec2 l=vec2((center-uAnchor.x)/uScale,(y-uAnchor.y)/uScale);
  float D=field(l);
  float th=0.2+0.32*h1(k+lift)+0.16*(n1(l.y*0.045+k*1.7+uTime*0.12)-0.5);
  float on=smoothstep(th,th+0.1,D);
  // broken into runs along the column, so they read as bars, not a fill; denser fields, longer runs
  float run=n1(l.y*0.09+k*3.7+lift+uTime*0.05);
  on*=smoothstep(0.62-0.4*D,0.7-0.4*D,run);
  // like the falling light: thin and dim where sparse, up to the wordmark's 2-of-4 line in the core
  float hw=uP*mix(0.07,wMax,clamp(D,0.,1.));
  float a=clamp(hw-abs(px-center)+0.5,0.,1.);
  return on*a*mix(0.35,0.7,clamp(D,0.,1.)); }
void main(){
  vec2 fc=gl_FragCoord.xy;
  float k=floor(fc.x/uP), c=(k+0.5)*uP;           // the engraving's own columns
  float I=bar(fc.x,c,fc.y,k,0.,0.21);
  float k2=floor(fc.x/uP-0.5), c2=(k2+1.)*uP;       // the half-period: lines crowd in the core
  I+=bar(fc.x,c2,fc.y,k2,57.,0.08)*smoothstep(0.7,0.9,field(vec2((c2-uAnchor.x)/uScale,(fc.y-uAnchor.y)/uScale)))*0.7;
  // the arms: a few bars leaning out toward the work, tapering at both ends
  for(int i=0;i<${MS};i++){ if(i>=uNS) break; vec4 s=uS[i];
    vec2 a=s.xy*uScale+uAnchor, b=s.zw*uScale+uAnchor; vec2 ab=b-a; float L=length(ab); if(L<1.) continue;
    float t=clamp(dot(fc-a,ab)/(L*L),0.,1.); float d=length(fc-(a+ab*t));
    float taper=smoothstep(0.,0.3,t)*(1.-smoothstep(0.65,1.,t));
    I+=clamp(uP*0.12-d+0.5,0.,1.)*taper*uSI[i]*0.85; }
  I=min(I,1.)*uTone;
  if(I<0.004) discard;
  o=vec4(uInk*I,I); }`;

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

const ease = (x) => {
  x = clamp(x, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
const lerpArr = (a, b, e) => a.map((v, i) => (Array.isArray(v) ? lerpArr(v, b[i], e) : v + (b[i] - v) * e));

/** A pose: { blobs: [[cx, cy, rx, ry, angle, weight]], arms: [[ox, oy, angleDeg, length, n, spread, intensity]], top: [y0, y1], floor: [y0, y1] }. Same counts in every pose of a figure. */
export function mixPose(a, b, k) {
  const e = ease(k);
  return { blobs: lerpArr(a.blobs, b.blobs, e), arms: lerpArr(a.arms, b.arms, e), top: lerpArr(a.top, b.top, e), floor: lerpArr(a.floor, b.floor, e) };
}
export function samplePose(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i + 1 < keys.length; i++) if (t < keys[i + 1][0]) return mixPose(keys[i][1], keys[i + 1][1], (t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]));
  return keys[keys.length - 1][1];
}
/** Slow breathing on top of any pose: the masses swell and the cluster sways by a little. Periodic in the loop. */
export function breathe(p, t, loop) {
  const n = Math.max(1, Math.round(loop / 4.5));
  const b = Math.sin((2 * Math.PI * t * n) / loop);
  return { ...p, blobs: p.blobs.map(([x, y, rx, ry, a, w], i) => [x + b * 0.6 * (i % 2 ? -1 : 1), y + b * 0.8, rx * (1 + b * 0.015), ry, a, w]) };
}

/** The arm bars as segments (cm, local), from an arm spec: n bars fanned around its direction. */
function armSegs(arms) {
  const segs = [];
  for (const [ox, oy, ang, len, n, spread, I] of arms) {
    if (I <= 0.01 || len < 2) continue;
    const N = Math.round(n);
    for (let j = 0; j < N; j++) {
      const f = N > 1 ? j / (N - 1) - 0.5 : 0;
      const a = ((ang + f * spread) * Math.PI) / 180;
      const off = f * 6; // the bars sit side by side across the arm
      const px = -Math.sin(a) * off, py = Math.cos(a) * off;
      const L = len * (0.86 + 0.14 * Math.sin(j * 2.3 + 1));
      segs.push([ox + px, oy + py, ox + px + Math.cos(a) * L, oy + py + Math.sin(a) * L, I * (0.75 + 0.25 * Math.cos(j * 1.7))]);
    }
  }
  return segs.slice(0, MS);
}

/**
 * The overlay draw for a pose. anchor: the world point under the figure (the floor at its feet,
 * or the seat's foot); the figure faces the camera's plane at that depth. tone ≈ 0.85 keeps it
 * dimmer than the work's brightest lines.
 */
export function barsDraw(pose, { anchor, vp, W, H = 240, tone = 0.85, time = 0 }) {
  const [ax, ay] = project(vp, anchor, W, H);
  const [, uy] = project(vp, [anchor[0], anchor[1] + 100, anchor[2]], W, H);
  const pxPerCm = (ay - uy) / 100;
  const segs = armSegs(pose.arms);
  return (gl, { dpr, spacing, ink, ch }) => {
    const { p, vao } = prog(gl);
    gl.useProgram(p.p);
    const u = p.u;
    gl.uniform2f(u.uAnchor, ax * dpr, ch - ay * dpr);
    gl.uniform1f(u.uScale, pxPerCm * dpr);
    gl.uniform1f(u.uP, spacing);
    gl.uniform1f(u.uLine, spacing * 0.5); // 2 px of a 4 px period, like the wordmark's bars
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uTone, tone);
    gl.uniform1f(u.uTop0, pose.top[0]);
    gl.uniform1f(u.uTop1, pose.top[1]);
    gl.uniform1f(u.uFloor0, pose.floor[0]);
    gl.uniform1f(u.uFloor1, pose.floor[1]);
    const B = new Float32Array(MB * 4), B2 = new Float32Array(MB * 2);
    pose.blobs.forEach(([x, y, rx, ry, a, w], i) => {
      B.set([x, y, rx, ry], i * 4);
      B2.set([a, w], i * 2);
    });
    gl.uniform4fv(u.uB, B);
    gl.uniform2fv(u.uB2, B2);
    gl.uniform1i(u.uNB, pose.blobs.length);
    const S = new Float32Array(MS * 4), SI = new Float32Array(MS);
    segs.forEach(([x0, y0, x1, y1, I], i) => {
      S.set([x0, y0, x1, y1], i * 4);
      SI[i] = I;
    });
    gl.uniform4fv(u.uS, S);
    gl.uniform1fv(u.uSI, SI);
    gl.uniform1i(u.uNS, segs.length);
    gl.uniform3fv(u.uInk, ink);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  };
}

/** Converts a world point to the figure's local cm (for arms that reach a prop). */
export function toLocal(vp, W, H, anchor, world) {
  const [ax, ay] = project(vp, anchor, W, H);
  const [, uy] = project(vp, [anchor[0], anchor[1] + 100, anchor[2]], W, H);
  const s = (ay - uy) / 100;
  const [wx, wy] = project(vp, world, W, H);
  return [(wx - ax) / s, (ay - wy) / s];
}
