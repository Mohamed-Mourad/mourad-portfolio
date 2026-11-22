/*
  The clearing's renderer, ported from experiments/creatures/worlds/butterfly/index.html (class
  Renderer). The mask pass draws the forest floor, the butterfly's planar shadow, the plants and
  the butterfly (lit solids: R tone, G ramp, B colour, A coverage) into a MaskTarget, then the
  shared "glow" lines pass engraves it. Shaders are the prototype's, line for line, with two
  additions: every program also writes the mask's flag (1 for the butterfly, 0 for the world) so
  the text limiter leaves the creature alone (06, section 1), and the floor's edge fade reads its
  extent from a uniform (the card's floor is overscanned).
*/
import { MaskTarget, hex, program, type Program } from "../engine/gl";
import { LinesPass, type TextCaps } from "../engine/lines";
import { clamp, type Mat4, type Vec3 } from "../engine/math";
import { BODY, WING, paintWing, type WingKind } from "./anatomy";
import type { Butterfly } from "./sim";
import { REST_Z, type Geometry, type Item, type Rand } from "./world";

const VS_WING = `#version 300 es
in vec2 aUV; uniform mat4 uVP, uBody; uniform float uSide, uTheta, uBend, uTwist, uVc, uUmax, uShadow, uSweep; uniform vec2 uVR; uniform vec3 uLight, uSunDir;
out vec2 vTex; out vec3 vWP; out vec3 vN;
void main(){ float cs=cos(uSweep), sn=sin(uSweep); float u=aUV.x*cs-aUV.y*sn, v=aUV.x*sn+aUV.y*cs; float th=uTheta+uBend*u*u; float c=cos(th), s=sin(th);
  vec3 p=vec3(uSide*(0.022+u*c), -v, 0.025+u*s+uTwist*(v-uVc)*u);
  vec4 wp=uBody*vec4(p,1.); vec3 w=wp.xyz;
  vN=normalize(mat3(uBody)*vec3(-uSide*s,0.,c));
  if(uShadow>0.5){ w=w-uSunDir*(w.z/uSunDir.z); w.z=0.; }
  vWP=w; vTex=vec2(aUV.x/uUmax,(aUV.y-uVR.x)/(uVR.y-uVR.x)); gl_Position=uVP*vec4(w,1.); }`;
const FS_WING = `#version 300 es
precision highp float; in vec2 vTex; in vec3 vWP; in vec3 vN; layout(location=0) out vec4 o; layout(location=1) out vec4 oFlag;
uniform sampler2D uPat; uniform vec3 uCam, uLight; uniform float uLightAmt, uFlash, uShadow, uShadowA;
void main(){ vec4 t=texture(uPat,vTex); if(t.a<0.5) discard;
  if(uShadow>0.5){ o=vec4(0.,0.,0.,uShadowA); oFlag=vec4(0.,0.,0.,uShadowA); return; }
  oFlag=vec4(1.);
  vec3 V=normalize(uCam-vWP), N=normalize(vN); bool up=dot(N,V)>0.; N=up?N:-N;
  vec3 L=normalize(uLight-vWP); float lam=max(dot(N,L),0.), ndv=max(dot(N,V),0.);
  // scales: each tiny scale tilts a little, so highlights break into glints
  vec2 cell=floor(vTex*vec2(70.,90.)); float h=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
  vec3 Nj=normalize(N+vec3((h-0.5)*0.22,(fract(h*7.13)-0.5)*0.22,0.));
  float spec=pow(max(dot(Nj,normalize(L+V)),0.),110.)*uLightAmt*0.28;
  float sheen=pow(max(dot(N,normalize(L+V)),0.),6.)*uLightAmt;
  float base=up?t.r:t.b, sat=up?clamp(t.g*1.15,0.,0.96):0.62; bool eye=up&&t.g>0.97;
  float tone=base*mix(0.55,1.08,mix(0.55,lam,uLightAmt))+(spec+sheen*0.22)*(up?1.:0.3);
  float ramp=up?clamp(0.08+0.42*base+(1.-ndv)*0.42+sheen*0.28+spec*0.45,0.,1.):clamp(0.04+0.6*base+(1.-ndv)*0.22+sheen*0.2,0.,1.);
  if(eye){ tone=mix(tone,1.,uFlash*0.85); ramp=mix(0.55,0.92,base)+uFlash*0.1; sat=1.; }
  o=vec4(clamp(tone,0.,1.),clamp(ramp,0.,1.),sat,smoothstep(0.03,0.24,ndv)); }`;
const VS_BODY = `#version 300 es
in vec3 aPos; uniform mat4 uVP, uBody; uniform vec3 uScale, uOff, uLight, uSunDir; uniform float uShadow;
out vec3 vWP, vN, vL;
void main(){ vec3 p=aPos*uScale+uOff; vec3 w=(uBody*vec4(p,1.)).xyz; vN=normalize(mat3(uBody)*(aPos/uScale)); vL=p;
  if(uShadow>0.5){ w=w-uSunDir*(w.z/uSunDir.z); w.z=0.; }
  vWP=w; gl_Position=uVP*vec4(w,1.); }`;
const FS_BODY = `#version 300 es
precision highp float; in vec3 vWP, vN, vL; layout(location=0) out vec4 o; layout(location=1) out vec4 oFlag;
uniform vec3 uCam, uLight; uniform float uTone, uStripe, uLightAmt, uShadow, uShadowA;
void main(){ if(uShadow>0.5){ o=vec4(0.,0.,0.,uShadowA); oFlag=vec4(0.,0.,0.,uShadowA); return; }
  oFlag=vec4(1.);
  vec3 N=normalize(vN), V=normalize(uCam-vWP), L=normalize(uLight-vWP);
  float lam=max(dot(N,L),0.), spec=pow(max(dot(N,normalize(L+V)),0.),16.)*uLightAmt, rim=pow(1.-max(dot(N,V),0.),2.);
  float tone=uTone*mix(0.6,1.,mix(0.6,lam,uLightAmt))+spec*0.18+rim*0.08;
  o=vec4(clamp(tone,0.,1.),0.22+rim*0.15,0.42,1.); }`;

// the clearing's plants, log and floor: lit solids in the same mask (R tone, G ramp, B colour, A coverage)
const VS_WORLD = `#version 300 es
in vec3 aPos; in vec3 aNor; in vec2 aUV; uniform mat4 uVP, uModel; uniform vec3 uScale; out vec3 vWP, vN, vL; out vec2 vUV;
uniform float uPattern, uClock;
void main(){ vec4 w=uModel*vec4(aPos*uScale,1.);
  if(uPattern>7.5){ float k=aUV.y*aUV.y; w.x+=(sin(uClock*1.3+w.x*1.7+w.y*2.3)*0.03+sin(uClock*2.9+w.x*5.1)*0.008)*k; w.y+=sin(uClock*1.1+w.x*2.2)*0.012*k; }   // grass in the breeze
  vWP=w.xyz; vN=normalize(mat3(uModel)*(aNor/uScale)); vL=aPos; vUV=aUV; gl_Position=uVP*w; }`;
// patterns: 0 stem, 1 bark, 2 leaf, 3 petal, 4 flower centre, 5 forest floor, 6 stone, 7 floret, 8 grass
const FS_WORLD = `#version 300 es
precision highp float; in vec3 vWP, vN, vL; in vec2 vUV; layout(location=0) out vec4 o; layout(location=1) out vec4 oFlag;
uniform vec3 uCam, uLight, uExt; uniform float uCalm, uTone, uSat, uRamp, uPattern, uLightAmt, uGlow, uClock;
float h3(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec3 bump(vec3 N, float h, float k){ vec3 dx=dFdx(vWP), dy=dFdy(vWP); float hx=dFdx(h), hy=dFdy(h);
  vec3 r1=cross(dy,N), r2=cross(N,dx); float det=dot(dx,r1); vec3 g=sign(det)*(hx*r1+hy*r2); return normalize(abs(det)*N-k*g); }
void main(){ oFlag=vec4(0.); vec3 N=normalize(vN), V=normalize(uCam-vWP); if(dot(N,V)<0.) N=-N; int P=int(uPattern+0.5);
  // dappled light through the canopy, drifting slowly
  float dap=smoothstep(0.5,0.75,vn(vec3(vWP.xy*1.6+vec2(uClock*0.05,0.),uClock*0.07)))*0.35+smoothstep(0.55,0.8,vn(vec3(vWP.xy*4.,uClock*0.1)))*0.15;
  if(P==1){ float g=vn(vec3(vUV.x*6.,vUV.y*40.,0.)); N=bump(N,g*0.8+vn(vL*30.)*0.3,0.01); }
  if(P==5){ N=bump(N,vn(vWP*14.)*0.7+vn(vWP*40.)*0.3,0.006); }
  if(P==6){ N=bump(N,vn(vWP*22.)*0.6,0.006); }
  vec3 L=normalize(uLight-vWP); float lam=max(dot(N,L),0.), ndv=max(dot(N,V),0.), back=max(dot(-N,L),0.);
  float amb=0.22+0.18*N.z, sun=lam*mix(0.35,1.,uLightAmt)+dap*0.35*(0.5+0.5*N.z);
  float spec=pow(max(dot(N,normalize(L+V)),0.),40.)*uLightAmt, rim=pow(1.-ndv,3.);
  float tone=uTone*(amb+sun*0.75)+spec*0.25+rim*0.08, ramp=uRamp+(1.-ndv)*0.08, sat=uSat;
  if(P==0){ tone*=0.9+0.1*sin(vUV.y*60.); }
  if(P==1){ float g=vn(vec3(vUV.x*6.,vUV.y*40.,0.)), moss=smoothstep(0.55,0.75,vn(vL*6.))*step(0.2,N.z); tone*=0.65+0.45*g; tone=mix(tone,uTone*1.1*(amb+sun),moss*0.6); ramp=mix(0.28,0.45,moss); sat=moss*0.25; }
  if(P==2){ vec2 q=vL.xy; float rib=1.-smoothstep(0.0,0.06,abs(q.x)), vein=1.-smoothstep(0.,0.05,abs(fract((q.y-abs(q.x)*0.8)*4.)-0.5)*2.-0.92);
    float thru=back*0.45; tone=uTone*(amb+sun*0.75+thru)*(1.-0.25*rib)*(1.-0.12*vein)+spec*0.4; ramp=0.4+thru*0.4; sat=uSat+thru*0.3; }
  if(P==3){ float tip=clamp(vL.y*0.5+0.5,0.,1.), thru=back*0.5; tone=uTone*(amb+sun*0.8+thru)*(0.7+0.4*tip)+spec*0.3; ramp=uRamp+0.25*tip+thru*0.15; sat=uSat; }
  if(P==4){ float d=smoothstep(0.35,0.6,vn(vL*26.)); N=bump(N,d,0.004); tone=uTone*(amb+lam*0.8)*(0.7+0.3*d); ramp=0.12+0.1*d; sat=0.9; }
  if(P==5){ float leafy=smoothstep(0.45,0.7,vn(vWP*3.5)), twigs=1.-smoothstep(0.,0.03,abs(fract(vn(vWP*2.)*6.+vWP.x*2.)-0.5));
    float fade=(1.-smoothstep(uExt.x-1.2,uExt.x,abs(vWP.x)))*(1.-smoothstep(uExt.z-0.6,uExt.z,vWP.y))*smoothstep(uExt.y,uExt.y+0.5,vWP.y);
    float back=smoothstep(-0.6,1.5,vWP.y); tone=uTone*(amb+sun*0.55)*(0.8+0.25*leafy)*(1.-0.2*twigs)*(1.-0.45*back); ramp=0.3+0.1*leafy; sat=leafy*0.07; o=vec4(clamp(tone,0.,1.),ramp,sat,fade); return; }
  if(P==7){ tone=uTone*(amb+sun*0.8+back*0.3)+spec*0.3; }
  if(P==8){ float v=vUV.y, r=vUV.x; tone=uTone*mix(0.08,mix(1.25,0.82,uCalm),pow(v,0.85))*(0.45+0.55*r)*(amb+sun*0.7+back*mix(0.35,0.15,uCalm))+spec*mix(0.2,0.03,uCalm)*v; ramp=0.34+0.12*v+0.06*r; sat=0.04+0.08*r*v;
    // card (06, after founder review): the sward's tips catch less light and thin out, so the engraving reads as grass, not static
    o=vec4(clamp(tone,0.,1.),clamp(ramp,0.,1.),clamp(sat,0.,1.),mix(1.,1.-0.45*v*v,uCalm)); return; }
  o=vec4(clamp(tone,0.,1.),clamp(ramp,0.,1.),clamp(sat,0.,1.),1.); }`;

/** The Studio ramp. Its middle stop (the prototype's #ff5a47) is the --studio accent. */
const RAMP_STOPS = ["#5a1650", "#c2265a", null, "#ff9a52", "#ffe0b0"] as const;

export type Scene = {
  b: Butterfly;
  VP: Mat4;
  cam: Vec3;
  light: Vec3;
  sunDir: Vec3;
  lightAmt: number;
  ground: Item[];
  items: Item[];
  clock: number;
  /** The mask's size: the canvas in CSS px, as the prototype. */
  fw: number;
  fh: number;
  spacing: number;
  bloomLod: number;
  /** Device-pixel x the line phase is measured from. */
  origin: number;
  /** The floor's extent for its edge fade: x, y0, y1. */
  ext: Vec3;
  caps: TextCaps | null;
  /** Card: calms the sward (0 = the prototype's). */
  calm: number;
};

type Mesh = { v: WebGLVertexArrayObject; count: number; arrays: boolean; big: boolean };
const U = (pr: Program, name: string) => pr.u[name] ?? null;

export class Renderer {
  private pWing: Program;
  private pBody: Program;
  private pWorld: Program;
  private lines: LinesPass;
  private sphere: WebGLVertexArrayObject;
  private sphereCount: number;
  private wingVAO: Record<WingKind, WebGLVertexArrayObject>;
  private wingCount: number;
  private tex: Record<WingKind, WebGLTexture | null>;
  private mesh: Record<string, Mesh> = {};
  private mask: MaskTarget;
  private buffers: WebGLBuffer[] = [];
  private vaos: WebGLVertexArrayObject[] = [];
  private ink: Vec3;
  private ramp: Float32Array;

  constructor(
    private gl: WebGL2RenderingContext,
    private canvas: HTMLCanvasElement,
    rand: Rand,
    palette: { ink: Vec3; accent: Vec3 },
  ) {
    this.ink = palette.ink;
    this.ramp = new Float32Array(RAMP_STOPS.flatMap((h) => (h ? hex(h) : palette.accent)));
    this.pWing = program(gl, VS_WING, FS_WING, ["aUV"]);
    this.pBody = program(gl, VS_BODY, FS_BODY, ["aPos"]);
    this.pWorld = program(gl, VS_WORLD, FS_WORLD, ["aPos", "aNor", "aUV"]);
    this.lines = new LinesPass(gl, "glow");
    // wing grid
    const N = 30, uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) uv.push(i / N, j / N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); }
    const wingVAO = {} as Record<WingKind, WebGLVertexArrayObject>;
    for (const kind of ["fore", "hind"] as const) {
      const W = WING[kind];
      const data = new Float32Array(uv.length);
      for (let k = 0; k < uv.length; k += 2) { data[k] = uv[k]! * W.umax; data[k + 1] = W.v0 + uv[k + 1]! * (W.v1 - W.v0); }
      wingVAO[kind] = this.vao(this.pWing, "aUV", data, 2, new Uint16Array(idx));
    }
    this.wingVAO = wingVAO;
    this.wingCount = idx.length;
    // unit sphere for the body (poles on y)
    const sp: number[] = [], si: number[] = [], SL = 18, ST = 12;
    for (let a = 0; a <= ST; a++) { const th = (a / ST) * Math.PI; for (let b = 0; b <= SL; b++) { const ph = (b / SL) * 2 * Math.PI; sp.push(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)); } }
    for (let a = 0; a < ST; a++) for (let b = 0; b < SL; b++) { const i0 = a * (SL + 1) + b; si.push(i0, i0 + SL + 1, i0 + 1, i0 + 1, i0 + SL + 1, i0 + SL + 2); }
    this.sphere = this.vao(this.pBody, "aPos", new Float32Array(sp), 3, new Uint16Array(si));
    this.sphereCount = si.length;
    // world meshes: sphere (with normals), capped cylinder along y, box
    const wsu: number[] = [];
    for (let a = 0; a <= ST; a++) for (let b = 0; b <= SL; b++) wsu.push(b / SL, a / ST);
    this.mesh.sphere = this.wmesh(sp, sp, wsu, si);
    const yp: number[] = [], yn: number[] = [], yu: number[] = [], yi: number[] = [], M = 12;
    for (let j = 0; j <= M; j++) { const a = (j / M) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); yp.push(c, -1, s, c, 1, s); yn.push(c, 0, s, c, 0, s); yu.push(j / M, 0, j / M, 1); }
    for (let j = 0; j < M; j++) { const i = j * 2; yi.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
    for (const y of [-1, 1]) {
      const b = yp.length / 3;
      yp.push(0, y, 0); yn.push(0, y, 0); yu.push(0.5, 0.5);
      for (let j = 0; j <= M; j++) { const a = (j / M) * 2 * Math.PI; yp.push(Math.cos(a), y, Math.sin(a)); yn.push(0, y, 0); yu.push(0.5, 0.5); }
      for (let j = 0; j < M; j++) yi.push(b, b + 1 + j, b + 2 + j);
    }
    this.mesh.cyl = this.wmesh(yp, yn, yu, yi);
    const cp: number[] = [], cn: number[] = [], cu: number[] = [], ci: number[] = [];
    for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]] as const) {
      const b = cp.length / 3, u = (ax + 1) % 3, v = (ax + 2) % 3;
      for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
        const p = [0, 0, 0]; p[ax] = s; p[u] = a; p[v] = c; cp.push(...p);
        const n = [0, 0, 0]; n[ax] = s; cn.push(...n); cu.push(a * 0.5 + 0.5, c * 0.5 + 0.5);
      }
      ci.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    this.mesh.cube = this.wmesh(cp, cn, cu, ci);
    // pattern textures (fore first, then hind: the order the random stream is drawn in)
    const tex = {} as Record<WingKind, WebGLTexture | null>;
    for (const kind of ["fore", "hind"] as const) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paintWing(kind, rand)); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      tex[kind] = t;
    }
    this.tex = tex;
    this.mask = new MaskTarget(gl, true);
  }

  private vao(p: Program, name: string, data: Float32Array, size: number, idx: Uint16Array | null) {
    const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); this.buffers.push(b);
    const l = p.a[name] ?? 0; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0);
    if (idx) { const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); this.buffers.push(e); }
    gl.bindVertexArray(null); this.vaos.push(v); return v;
  }
  private wmesh(p: number[], n: number[], uv: number[], idx: number[] | null): Mesh {
    const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v);
    ([[p, 3], [n, 3], [uv, 2]] as const).forEach(([d, s], i) => {
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); this.buffers.push(b);
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 0, 0);
    });
    this.vaos.push(v);
    if (!idx) { gl.bindVertexArray(null); return { v, count: p.length / 3, arrays: true, big: false }; }
    // 32-bit indices only if a mesh ever outgrows 16-bit ones
    const big = p.length / 3 > 65535;
    const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(idx) : new Uint16Array(idx), gl.STATIC_DRAW); this.buffers.push(e);
    gl.bindVertexArray(null);
    return { v, count: idx.length, arrays: false, big };
  }
  addGeometry(name: string, g: Geometry) {
    this.mesh[name] = this.wmesh(g.P, g.N, g.U, g.I);
  }

  private drawWorld(items: Item[], VP: Mat4, cam: Vec3, light: Vec3, lightAmt: number, clock: number, ext: Vec3, calm: number) {
    const gl = this.gl, S = this.pWorld;
    gl.useProgram(S.p);
    gl.uniformMatrix4fv(U(S, "uVP"), false, VP); gl.uniform3fv(U(S, "uCam"), cam); gl.uniform3fv(U(S, "uLight"), light);
    gl.uniform1f(U(S, "uLightAmt"), lightAmt); gl.uniform1f(U(S, "uClock"), clock); gl.uniform3fv(U(S, "uExt"), ext); gl.uniform1f(U(S, "uCalm"), calm);
    const uModel = U(S, "uModel"), uScale = U(S, "uScale"), uTone = U(S, "uTone"), uSat = U(S, "uSat"), uRamp = U(S, "uRamp"), uPattern = U(S, "uPattern");
    let bound: Mesh | null = null;
    for (const it of items) {
      const m = this.mesh[it.mesh];
      if (!m) continue;
      if (m !== bound) { gl.bindVertexArray(m.v); bound = m; }
      gl.uniformMatrix4fv(uModel, false, it.model); gl.uniform3fv(uScale, it.scale);
      gl.uniform1f(uTone, it.tone); gl.uniform1f(uSat, it.sat); gl.uniform1f(uRamp, it.ramp); gl.uniform1f(uPattern, it.pattern);
      if (m.arrays) gl.drawArrays(gl.TRIANGLES, 0, m.count);
      else gl.drawElements(gl.TRIANGLES, m.count, m.big ?gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0);
    }
  }

  draw(scene: Scene) {
    const gl = this.gl, { b, VP, cam, light, sunDir, lightAmt, fw, fh, ground, items, clock, ext } = scene;
    this.mask.ensure(fw, fh);
    this.mask.begin();
    gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    // the forest floor first, then the butterfly's shadow darkens it, then everything that stands on it
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS);
    this.drawWorld(ground, VP, cam, light, lightAmt, clock, ext, scene.calm);
    const B = b.bodyMatrix(), altitude = b.pos[2] - REST_Z, shadowA = (0.22 + 0.35 * lightAmt) * clamp(1 - altitude * 0.45, 0.15, 1);
    for (const pass of ["shadow", "lit"] as const) {
      const sh = pass === "shadow";
      if (sh) { gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); }
      else { gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); this.drawWorld(items, VP, cam, light, lightAmt, clock, ext, scene.calm); }
      const W = this.pWing; gl.useProgram(W.p);
      gl.uniformMatrix4fv(U(W, "uVP"), false, VP); gl.uniformMatrix4fv(U(W, "uBody"), false, B);
      gl.uniform3fv(U(W, "uLight"), light); gl.uniform3fv(U(W, "uSunDir"), sunDir); gl.uniform3fv(U(W, "uCam"), cam); gl.uniform1f(U(W, "uLightAmt"), lightAmt);
      gl.uniform1f(U(W, "uFlash"), b.flash); gl.uniform1f(U(W, "uShadow"), sh ? 1 : 0); gl.uniform1f(U(W, "uShadowA"), shadowA);
      gl.activeTexture(gl.TEXTURE0); gl.uniform1i(U(W, "uPat"), 0);
      for (const kind of ["hind", "fore"] as const) {
        const Wg = WING[kind]; gl.bindTexture(gl.TEXTURE_2D, this.tex[kind]); gl.bindVertexArray(this.wingVAO[kind]);
        gl.uniform1f(U(W, "uTheta"), kind === "fore" ? b.thF.x : b.thH.x); gl.uniform1f(U(W, "uBend"), kind === "fore" ? b.bendF : b.bendH);
        gl.uniform1f(U(W, "uTwist"), kind === "fore" ? b.twF : b.twH); gl.uniform1f(U(W, "uSweep"), kind === "fore" ? b.sweepF : 0); gl.uniform1f(U(W, "uVc"), Wg.vc); gl.uniform1f(U(W, "uUmax"), Wg.umax); gl.uniform2f(U(W, "uVR"), Wg.v0, Wg.v1);
        for (const side of [-1, 1]) { gl.uniform1f(U(W, "uSide"), side); gl.drawElements(gl.TRIANGLES, this.wingCount, gl.UNSIGNED_SHORT, 0); }
      }
      const P = this.pBody; gl.useProgram(P.p); gl.bindVertexArray(this.sphere);
      gl.uniformMatrix4fv(U(P, "uVP"), false, VP); gl.uniformMatrix4fv(U(P, "uBody"), false, B);
      gl.uniform3fv(U(P, "uLight"), light); gl.uniform3fv(U(P, "uSunDir"), sunDir); gl.uniform3fv(U(P, "uCam"), cam); gl.uniform1f(U(P, "uLightAmt"), lightAmt);
      gl.uniform1f(U(P, "uShadow"), sh ? 1 : 0); gl.uniform1f(U(P, "uShadowA"), shadowA);
      for (const [sc, off, tone] of BODY) {
        gl.uniform3fv(U(P, "uScale"), sc); gl.uniform3fv(U(P, "uOff"), off); gl.uniform1f(U(P, "uTone"), tone); gl.uniform1f(U(P, "uStripe"), 0);
        gl.drawElements(gl.TRIANGLES, this.sphereCount, gl.UNSIGNED_SHORT, 0);
      }
    }
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    this.lines.draw(this.mask, this.canvas, { spacing: scene.spacing, bloom: 0.32, bloomLod: scene.bloomLod, origin: scene.origin, ink: this.ink, ramp: this.ramp, caps: scene.caps });
  }

  destroy() {
    const gl = this.gl;
    for (const p of [this.pWing, this.pBody, this.pWorld]) gl.deleteProgram(p.p);
    this.lines.dispose();
    for (const v of this.vaos) gl.deleteVertexArray(v);
    for (const b of this.buffers) gl.deleteBuffer(b);
    gl.deleteTexture(this.tex.fore);
    gl.deleteTexture(this.tex.hind);
    this.mask.dispose();
  }
}
