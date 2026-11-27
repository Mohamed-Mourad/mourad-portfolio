// Crisp 2D marks drawn after the engraving (prompt 12): the things the engraving can't draw
// cleanly because they are thin, curved or small. Jumper wires engraved come out as dotted arcs;
// a tablet's controls engraved come out as noise. Each mark is a filled quad, a circle or a stroke
// (a polyline), anti-aliased over one device pixel, in the ink or the arm's accent, at its own
// brightness. Coordinates are band CSS px.
import { program } from "./render/index.js";

const MAX = 96;
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
// Each primitive: a = (x0, y0, x1, y1), b = (kind, width/radius, intensity, accent), q = 2 more points for quads.
const FS = `#version 300 es
precision highp float; out vec4 o;
uniform vec4 uA[${MAX}]; uniform vec4 uB[${MAX}]; uniform vec4 uQ[${MAX}]; uniform int uN; uniform vec3 uInk, uAcc; uniform float uDpr, uH;
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-4),0.,1.); return length(pa-ba*h); }
float cr(vec2 a, vec2 b){ return a.x*b.y-a.y*b.x; }
float quad(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d){
  // signed distance-ish to a convex quad: inside when all edges agree; outside, the nearest edge
  float s1=cr(b-a,p-a), s2=cr(c-b,p-b), s3=cr(d-c,p-c), s4=cr(a-d,p-d);
  bool inside=(s1>=0.&&s2>=0.&&s3>=0.&&s4>=0.)||(s1<=0.&&s2<=0.&&s3<=0.&&s4<=0.);
  float e=min(min(seg(p,a,b),seg(p,b,c)),min(seg(p,c,d),seg(p,d,a)));
  return inside?-e:e; }
void main(){
  vec2 p=vec2(gl_FragCoord.x, uH-gl_FragCoord.y)/uDpr; // band CSS px, y down
  float px=1./uDpr; vec3 col=vec3(0.); float al=0.;
  for(int i=0;i<${MAX};i++){ if(i>=uN) break;
    vec4 a=uA[i], b=uB[i]; float d;
    if(b.x<0.5) d=seg(p,a.xy,a.zw)-b.y*0.5;                    // a stroke segment
    else if(b.x<1.5) d=length(p-a.xy)-b.y;                     // a circle
    else d=quad(p,a.xy,a.zw,uQ[i].xy,uQ[i].zw);                // a filled quad
    float cover=clamp(0.5-d/px,0.,1.)*b.z;
    if(cover<=0.) continue;
    vec3 c=mix(uInk,uAcc,b.w);
    col=c*cover+col*(1.-cover); al=cover+al*(1.-cover); }
  if(al<0.003) discard;
  o=vec4(col,al); }`;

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

/** A list of marks, drawn in order (later on top). */
export class Marks {
  list = [];
  /** A polyline stroke (width in px). */
  stroke(pts, w, I = 1, acc = 0) {
    for (let i = 0; i + 1 < pts.length; i++) this.list.push({ a: [...pts[i], ...pts[i + 1]], b: [0, w, I, acc], q: [0, 0, 0, 0] });
    return this;
  }
  circle(c, r, I = 1, acc = 0) {
    this.list.push({ a: [c[0], c[1], 0, 0], b: [1, r, I, acc], q: [0, 0, 0, 0] });
    return this;
  }
  /** A filled convex quad (four points in order). */
  quad(p0, p1, p2, p3, I = 1, acc = 0) {
    this.list.push({ a: [...p0, ...p1], b: [2, 0, I, acc], q: [...p2, ...p3] });
    return this;
  }
  /** A quadratic curve as a smooth stroke. */
  curve(a, c, b, w, I = 1, acc = 0, n = 14) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
    }
    return this.stroke(pts, w, I, acc);
  }
  draw() {
    const list = this.list.slice(0, MAX);
    return (gl, { dpr, ink, ch, accent }) => {
      const { p, vao } = prog(gl);
      gl.useProgram(p.p);
      const u = p.u;
      const A = new Float32Array(MAX * 4), B = new Float32Array(MAX * 4), Q = new Float32Array(MAX * 4);
      list.forEach((m, i) => {
        A.set(m.a, i * 4);
        B.set(m.b, i * 4);
        Q.set(m.q, i * 4);
      });
      gl.uniform4fv(u.uA, A);
      gl.uniform4fv(u.uB, B);
      gl.uniform4fv(u.uQ, Q);
      gl.uniform1i(u.uN, list.length);
      gl.uniform3fv(u.uInk, ink);
      gl.uniform3fv(u.uAcc, accent);
      gl.uniform1f(u.uDpr, dpr);
      gl.uniform1f(u.uH, ch);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    };
  }
}
