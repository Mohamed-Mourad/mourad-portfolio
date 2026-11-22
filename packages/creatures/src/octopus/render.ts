/*
  The octopus's renderer: engraved solids, tubes and membranes with a shadow-mapped key light,
  ported from experiments/creatures/octopus/index.html. The mask pass and the shadow pass are its
  own; the striation pass is the engine's LinesPass, variant "ground" (the prototype's FS_LINES
  plus uOrigin).
*/
import { MaskTarget, program, type Program } from "../engine/gl";
import { LinesPass, type LinesParams } from "../engine/lines";
import { v3, type Mat4, type Vec3 } from "../engine/math";
import { NP, armR, type Octopus } from "./sim";

const VS_SOLID = `#version 300 es
in vec3 aPos; in vec3 aNor; in vec2 aUV; uniform mat4 uVP, uModel; uniform vec3 uScale; uniform float uShape; out vec3 vWP, vN, vL; out vec2 vUV;
void main(){ vec3 p=aPos, n=aNor;
  if(uShape>0.5){ float s=p.y, kx=1.+0.2*s, kz=1.+0.1*s-0.07*s*s; p.x*=kx; p.z*=kz; p.y*=1.+0.04*s; n=normalize(vec3(n.x/kx,n.y,n.z/kz)); }   // a pear-shaped mantle
  vec4 w=uModel*vec4(p*uScale,1.); vWP=w.xyz; vN=normalize(mat3(uModel)*(n/uScale)); vL=aPos; vUV=aUV; gl_Position=uVP*w; }`;
const FS_DEPTH = `#version 300 es
precision highp float; out vec4 o; void main(){ o=vec4(1.); }`;
const FS_SOLID = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vWP, vN, vL; in vec2 vUV; out vec4 o;
uniform vec3 uCam, uLight, uKey, uGaze; uniform float uTone, uSat, uRamp, uPattern, uTime, uNoise, uClock, uBlink, uPupil; uniform vec4 uSkin;
uniform mat4 uLVP; uniform sampler2DShadow uShadow;
float h3(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float caustic(vec3 p){ float a=vn(vec3(p.xy*8.,uClock*0.4)), b=vn(vec3(p.xy*8.+vec2(3.1,1.7),uClock*0.4+4.)); return pow(1.-abs(a-b)*2.,9.); }
vec3 bump(vec3 N, float h, float k){ vec3 dx=dFdx(vWP), dy=dFdy(vWP); float hx=dFdx(h), hy=dFdy(h);
  vec3 r1=cross(dy,N), r2=cross(N,dx); float det=dot(dx,r1); vec3 g=sign(det)*(hx*r1+hy*r2); return normalize(abs(det)*N-k*g); }
// soft shadow from the aquarium lamp above (5x5 PCF); wider on the sand, so contact shadows pool under the animal
float shade(float soft){ vec4 lp=uLVP*vec4(vWP,1.); vec3 q=lp.xyz/lp.w*0.5+0.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) return 1.;
  float s=0., ts=soft/1024.; for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++) s+=texture(uShadow,vec3(q.xy+vec2(i,j)*ts,q.z-0.003)); return s/25.; }
void main(){ vec3 N=normalize(vN), V=normalize(uCam-vWP); if(dot(N,V)<0.) N=-N;
  bool isSkin=uPattern>2.5&&uPattern<5.5, isArm=uPattern>4.5&&uPattern<5.5, isEye=uPattern>3.5&&uPattern<4.5; vec3 q=vL*uNoise;
  float m=vn(q*3.)*0.6+vn(q*7.)*0.4, sp=vn(q*40.), chrom=smoothstep(0.7,0.9,sp)*0.7, pap=smoothstep(0.68,0.95,vn(q*16.));
  float sk=0., ring=0., inner=0.;
  if(isArm){ float th=vUV.y*6.2831853, ven=cos(th);   // suckers: two staggered rows on the flat underside
    if(ven>0.15){ float side=sin(th), qq=vUV.x*34.+(side>0.?0.5:0.); vec2 c=vec2(fract(qq)-0.5,(abs(side)-0.4)*2.3);
      float r=length(c)/max(0.46-0.3*vUV.x,0.13); sk=1.-smoothstep(0.92,1.,r); ring=smoothstep(0.5,0.62,r)*sk; inner=1.-smoothstep(0.38,0.5,r); } }
  if(isSkin&&!isEye) N=bump(N, pap*(isArm?0.9:0.5)+m*0.25+ring*1.1-inner*0.6*sk+(isArm?0.035*sin(vUV.x*150.):0.), isArm?0.011:0.007);
  float ndv=max(dot(N,V),0.), sh=shade(uPattern>6.5?3.6:1.5);
  vec3 Lk=normalize(uKey), Lf=normalize(uLight), Lr=normalize(vec3(-0.25,0.95,0.4));
  float wrap=isSkin?0.45:0.1, dk=max((dot(N,Lk)+wrap)/(1.+wrap),0.)*mix(0.22,1.,sh), df=max(dot(N,Lf),0.);
  float rim=pow(1.-ndv,3.)*clamp(dot(N,Lr)+0.45,0.,1.), lam=0.14+dk*0.8+df*0.34;
  float specK=pow(max(dot(N,normalize(Lk+V)),0.),isSkin?56.:30.)*sh, specF=pow(max(dot(N,normalize(Lf+V)),0.),isSkin?44.:24.), sheen=pow(max(dot(N,normalize(Lk+V)),0.),10.)*sh;
  float spec=specK*0.95+specF*0.35+sheen*0.08, cst=caustic(vWP)*max(N.z,0.)*sh;
  float tone=uTone*lam+spec*0.25*uTone+rim*0.3*uTone, ramp=uRamp+(1.-ndv)*0.12, sat=uSat;
  if(isSkin){ // a pale animal whose blue lives in its patterns; wet highlights, a cool rim, light wrapping into the flesh
    float cloud=smoothstep(0.24,0.,abs(fract(q.z*1.3+q.x*0.5-uTime*0.5)-0.5))*uSkin.w;
    float net=(1.-smoothstep(0.,0.1,abs(vn(q*3.4)-0.5)))*(0.55+0.45*vn(q*1.3)), blot=smoothstep(0.42,0.7,vn(q*2.2+3.));
    float b=0.58-(m-0.5)*(0.3+0.4*uSkin.x)-net*(0.1+0.16*uSkin.x)-chrom*(0.06+0.12*uSkin.x)+pap*0.12-cloud*0.38;
    b=mix(b,b*0.42,uSkin.y); b=mix(b,0.95,uSkin.z);
    tone=b*lam*(uTone/0.62)+spec*0.5*(uTone/0.62)+rim*0.5+cst*0.16; ramp=0.38+0.32*m+0.12*blot+(1.-ndv)*0.2+spec*0.15+rim*0.25-uSkin.y*0.2+uSkin.z*0.25;
    sat=clamp(0.26+blot*(0.3+0.5*uSkin.x)+net*0.3+chrom*0.5*uSkin.x+cloud*0.6+uSkin.y*0.45+rim*0.3,0.,1.)*(1.-uSkin.z*0.8);
    if(sk>0.){ tone=mix(tone,mix(0.74,0.24,inner)*lam+spec*0.5,sk); ramp=mix(ramp,0.8,sk); sat=mix(sat,0.12,sk); } }
  if(isEye){ // a wet eye: lidded iris, a level pupil that narrows or widens, an occasional blink
    vec3 p=normalize(vL), g=normalize(uGaze); float c=dot(p,g);
    if(p.z<1.-2.*uBlink&&c>0.42){ vec3 hz=cross(g,vec3(0,0,1)); hz=length(hz)<1e-3?vec3(1,0,0):normalize(hz); vec3 vt=cross(hz,g), qv=p-g*c;
      float iris=smoothstep(0.42,0.5,c); tone=mix(tone,(0.62+0.25*m)*lam,iris); ramp=mix(ramp,0.9,iris); sat=mix(sat,0.5,iris);
      float x=dot(qv,hz)/mix(0.46,0.3,uPupil), z=dot(qv,vt)/mix(0.11,0.3,uPupil), pu=1.-smoothstep(0.85,1.,x*x+z*z);
      tone=mix(tone,0.03,pu); ramp=mix(ramp,0.05,pu); tone+=specK*1.6*iris+specF*0.6*iris; }
    float lidEdge=1.-smoothstep(0.0,0.06,abs(p.z-(1.-2.*uBlink))); tone*=1.-0.6*lidEdge*step(0.02,uBlink); }
  if(uPattern>5.5&&uPattern<6.5){ tone=0.8*lam+specK*1.3+specF*0.5+cst*0.2; ramp=0.6; sat=0.; }   // steel
  if(uPattern>6.5){ float gr=vn(vWP*70.)*0.5+vn(vWP*24.)*0.5, rip=0.5+0.5*sin(vWP.x*18.+vn(vWP*3.)*6.);   // sand
    tone=uTone*(0.8+0.25*gr)*(0.82+0.18*rip)*(0.22+0.78*sh)+cst*0.22; ramp=0.6; sat=cst*0.3; }
  if(uPattern<0.5){ tone+=cst*0.25; sat=max(sat,cst*0.3); }
  o=vec4(clamp(tone,0.,1.),clamp(ramp,0.,1.),sat,1.); }`;

const I4 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const ONE: Vec3 = [1, 1, 1];

type MeshName = "cube" | "sphere" | "hex" | "tube" | "web";
type Mesh = { v: WebGLVertexArrayObject; count: number; bufs: Partial<Record<"aPos" | "aNor" | "aUV", WebGLBuffer>>; p: Float32Array; n: Float32Array; uv: Float32Array | null };
export type Item = { mesh: MeshName; model?: Mat4; scale?: readonly number[]; tone: number; pattern?: number; cast?: boolean; noise?: number; shape?: number; sat?: number; ramp?: number; count?: number };
export type DrawArgs = {
  VP: Mat4; cam: Vec3; items: Item[]; fw: number; fh: number; light: Vec3; key: Vec3; LVP: Mat4; skin: number[]; gaze: Vec3;
  time: number; clock: number; blink: number; pupil: number; lines: Omit<LinesParams, "ink" | "ramp"> & { bg: readonly number[] };
};

export class Renderer {
  readonly gl: WebGL2RenderingContext;
  private pS: Program;
  private pD: Program;
  private lines: LinesPass;
  private mask: MaskTarget;
  private SM = 1024;
  private sdepth: WebGLTexture | null;
  private sfbo: WebGLFramebuffer | null;
  private buffers: WebGLBuffer[] = [];
  private vaos: WebGLVertexArrayObject[] = [];
  cube: Mesh;
  sphere: Mesh;
  hex: Mesh;
  tube: Mesh;
  web: Mesh;
  readonly WK = 13;

  constructor(
    gl: WebGL2RenderingContext,
    private canvas: HTMLCanvasElement,
    private ink: readonly number[],
    private ramp: Float32Array,
  ) {
    this.gl = gl;
    const attribs = ["aPos", "aNor", "aUV"];
    this.pS = program(gl, VS_SOLID, FS_SOLID, attribs);
    this.pD = program(gl, VS_SOLID, FS_DEPTH, attribs);
    this.lines = new LinesPass(gl, "ground");
    this.mask = new MaskTarget(gl);
    // shadow map: the aquarium lamp's view of the scene
    this.sdepth = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.sdepth); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.SM, this.SM);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.sfbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sfbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.sdepth, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const cp: number[] = [], cn: number[] = [], ci: number[] = [];
    for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]] as const) {
      const b = cp.length / 3, u = (ax + 1) % 3, v = (ax + 2) % 3;
      for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { const p = [0, 0, 0]; p[ax] = s; p[u] = a; p[v] = c; cp.push(...p); const n = [0, 0, 0]; n[ax] = s; cn.push(...n); }
      ci.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    this.cube = this.mesh(cp, cn, null, ci);
    const sp: number[] = [], si: number[] = [], SL = 22, ST = 16;
    for (let a = 0; a <= ST; a++) { const th = (a / ST) * Math.PI; for (let b = 0; b <= SL; b++) { const ph = (b / SL) * 2 * Math.PI; sp.push(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)); } }
    for (let a = 0; a < ST; a++) for (let b = 0; b < SL; b++) { const i0 = a * (SL + 1) + b; si.push(i0, i0 + SL + 1, i0 + 1, i0 + 1, i0 + SL + 1, i0 + SL + 2); }
    this.sphere = this.mesh(sp, sp, null, si);
    const hp: number[] = [], hn: number[] = [], hi: number[] = []; // hex prism, for the nuts
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * 2 * Math.PI, a1 = ((i + 1) / 6) * 2 * Math.PI, am = (a0 + a1) / 2, b = hp.length / 3;
      for (const [a, z] of [[a0, -1], [a1, -1], [a1, 1], [a0, 1]] as const) { hp.push(Math.cos(a), Math.sin(a), z); hn.push(Math.cos(am), Math.sin(am), 0); }
      hi.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    for (const z of [-1, 1]) {
      const b = hp.length / 3; hp.push(0, 0, z); hn.push(0, 0, z);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * Math.PI; hp.push(Math.cos(a), Math.sin(a), z); hn.push(0, 0, z); }
      for (let i = 0; i < 6; i++) hi.push(b, b + 1 + i, b + 1 + ((i + 1) % 6));
    }
    this.hex = this.mesh(hp, hn, null, hi);
    // dynamic: arm tubes (8 arms x NP rings x 13 verts) and the web between arm roots
    const M = 12, ring = M + 1, ti: number[] = [];
    for (let a = 0; a < 8; a++) { const o = a * NP * ring; for (let k = 0; k < NP - 1; k++) for (let j = 0; j < M; j++) { const i0 = o + k * ring + j; ti.push(i0, i0 + ring, i0 + 1, i0 + 1, i0 + ring, i0 + ring + 1); } }
    this.tube = this.mesh(new Float32Array(8 * NP * ring * 3), new Float32Array(8 * NP * ring * 3), new Float32Array(8 * NP * ring * 2), ti, true);
    const WK = this.WK, wi: number[] = [];
    for (let a = 0; a < 8; a++) { const o = a * WK * 2; for (let k = 0; k < WK - 1; k++) { const i0 = o + k * 2; wi.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2); } }
    this.web = this.mesh(new Float32Array(8 * WK * 2 * 3), new Float32Array(8 * WK * 2 * 3), new Float32Array(8 * WK * 2 * 2), wi, true);
  }
  private mesh(p: number[] | Float32Array, n: number[] | Float32Array, uv: Float32Array | null, idx: number[], dynamic = false): Mesh {
    const gl = this.gl, v = gl.createVertexArray();
    this.vaos.push(v);
    gl.bindVertexArray(v);
    const bufs: Mesh["bufs"] = {};
    const P = p instanceof Float32Array ? p : new Float32Array(p), N = n instanceof Float32Array ? n : new Float32Array(n);
    for (const [name, data, size] of [["aPos", P, 3], ["aNor", N, 3], ["aUV", uv, 2]] as const) {
      const l = gl.getAttribLocation(this.pS.p, name);
      if (!data) { if (l >= 0) { gl.disableVertexAttribArray(l); gl.vertexAttrib2f(l, 0, 0); } continue; }
      const b = gl.createBuffer(); this.buffers.push(b);
      gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); bufs[name] = b;
    }
    const e = gl.createBuffer(); this.buffers.push(e);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { v, count: idx.length, bufs, p: P, n: N, uv };
  }
  upload(m: Mesh) {
    const gl = this.gl;
    for (const [name, data] of [["aPos", m.p], ["aNor", m.n], ["aUV", m.uv]] as const) {
      const b = m.bufs[name];
      if (!b || !data) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    }
  }
  draw({ VP, cam, items, fw, fh, light, key, LVP, skin, gaze, time, clock, blink, pupil, lines }: DrawArgs) {
    const gl = this.gl;
    this.mask.ensure(fw, fh);
    // shadow pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sfbo); gl.viewport(0, 0, this.SM, this.SM); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    const D = this.pD; gl.useProgram(D.p); gl.uniformMatrix4fv(D.u.uVP ?? null, false, LVP);
    for (const it of items) {
      if (it.cast === false) continue;
      const m = this[it.mesh]; gl.bindVertexArray(m.v);
      gl.uniformMatrix4fv(D.u.uModel ?? null, false, it.model || I4); gl.uniform3fv(D.u.uScale ?? null, it.scale || ONE); gl.uniform1f(D.u.uShape ?? null, it.shape || 0);
      gl.drawElements(gl.TRIANGLES, it.count || m.count, gl.UNSIGNED_SHORT, 0);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.mask.fbo); gl.viewport(0, 0, fw, fh);
    gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    const S = this.pS, u = S.u; gl.useProgram(S.p);
    gl.uniformMatrix4fv(u.uVP ?? null, false, VP); gl.uniform3fv(u.uCam ?? null, cam); gl.uniform3fv(u.uLight ?? null, light); gl.uniform3fv(u.uKey ?? null, key); gl.uniformMatrix4fv(u.uLVP ?? null, false, LVP);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.sdepth); gl.uniform1i(u.uShadow ?? null, 1); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(u.uBlink ?? null, blink); gl.uniform1f(u.uPupil ?? null, pupil);
    gl.uniform4fv(u.uSkin ?? null, skin); gl.uniform3fv(u.uGaze ?? null, gaze); gl.uniform1f(u.uTime ?? null, time); gl.uniform1f(u.uClock ?? null, clock);
    for (const it of items) {
      const m = this[it.mesh]; gl.bindVertexArray(m.v);
      gl.uniformMatrix4fv(u.uModel ?? null, false, it.model || I4); gl.uniform3fv(u.uScale ?? null, it.scale || ONE);
      gl.uniform1f(u.uShape ?? null, it.shape || 0); gl.uniform1f(u.uTone ?? null, it.tone); gl.uniform1f(u.uSat ?? null, it.sat || 0); gl.uniform1f(u.uRamp ?? null, it.ramp || 0); gl.uniform1f(u.uPattern ?? null, it.pattern || 0); gl.uniform1f(u.uNoise ?? null, it.noise || 1);
      gl.drawElements(gl.TRIANGLES, it.count || m.count, gl.UNSIGNED_SHORT, 0);
    }
    gl.bindVertexArray(null);
    this.lines.draw(this.mask, this.canvas, { ...lines, ink: this.ink, ramp: this.ramp });
  }
  destroy() {
    const gl = this.gl;
    for (const b of this.buffers) gl.deleteBuffer(b);
    for (const v of this.vaos) gl.deleteVertexArray(v);
    gl.deleteTexture(this.sdepth); gl.deleteFramebuffer(this.sfbo);
    this.mask.dispose();
    gl.deleteProgram(this.pS.p); gl.deleteProgram(this.pD.p); gl.deleteProgram(this.lines.prog.p);
    this.buffers = []; this.vaos = [];
  }
}

// fill the arm-tube and web buffers from the arms' curves
export function buildArms(oc: Octopus, r: Renderer) {
  const M = 12, ring = M + 1, P = r.tube.p, Nn = r.tube.n, U = r.tube.uv!;
  oc.arms.forEach((arm, a) => {
    const pts = arm.pts, o = a * NP * ring;
    let N1: Vec3 | null = null;
    for (let k = 0; k < NP; k++) {
      const u = k / (NP - 1), p = pts[k]!, T = v3.norm(v3.sub(pts[Math.min(NP - 1, k + 1)]!, pts[Math.max(0, k - 1)]!));
      // the sucker side is carried along the arm without twisting (parallel transport), starting toward the mouth
      if (!N1) { const out = v3.norm([T[0], T[1], 0]); N1 = v3.add(v3.scale(out, -0.6), [0, 0, -1]); }
      N1 = v3.sub(N1, v3.scale(T, v3.dot(N1, T))); N1 = v3.len(N1) < 1e-5 ? v3.norm(v3.cross(T, [0, 1, 0])) : v3.norm(N1);
      const N2 = v3.cross(T, N1), rr = armR(u);
      for (let j = 0; j <= M; j++) {
        const th = (j / M) * 2 * Math.PI, c = Math.cos(th), s = Math.sin(th), fl = c > 0 ? 0.74 : 1, d = v3.add(v3.scale(N1, c * fl), v3.scale(N2, s)), n = v3.norm(v3.add(v3.scale(N1, c / fl), v3.scale(N2, s))), q = o + k * ring + j;
        P[q * 3] = p[0] + d[0] * rr; P[q * 3 + 1] = p[1] + d[1] * rr; P[q * 3 + 2] = p[2] + d[2] * rr; Nn[q * 3] = n[0]; Nn[q * 3 + 1] = n[1]; Nn[q * 3 + 2] = n[2]; U[q * 2] = u; U[q * 2 + 1] = j / M;
      }
    }
  });
  // the interbrachial web: a membrane between neighbouring arm roots
  const WK = r.WK, WP = r.web.p, WN = r.web.n;
  const at = (P: Vec3[], s: number) => { const i = Math.min(Math.floor(s), NP - 2), f = s - i; return v3.lerp(P[i]!, P[i + 1]!, f); };
  for (let a = 0; a < 8; a++) {
    const A0 = oc.arms[a]!.pts, B0 = oc.arms[(a + 1) % 8]!.pts, A: Vec3[] = [], B: Vec3[] = [];
    for (let k = 0; k < WK; k++) { A.push(at(A0, k * 0.62)); B.push(at(B0, k * 0.62)); }
    for (let k = 0; k < WK; k++) {
      const depth = 1 - Math.pow(k / (WK - 1), 1.2) * 0.85, pa = v3.lerp(A[k]!, B[k]!, (1 - depth) * 0.5), pb = v3.lerp(B[k]!, A[k]!, (1 - depth) * 0.5);
      const nA = v3.cross(v3.sub(A[Math.min(k + 1, WK - 1)]!, A[Math.max(k - 1, 0)]!), v3.sub(pb, pa)); const n = v3.norm(nA[2] < 0 ? v3.scale(nA, -1) : nA);
      for (const [i, p] of [[0, pa], [1, pb]] as const) { const q = (a * WK + k) * 2 + i; WP[q * 3] = p[0]; WP[q * 3 + 1] = p[1]; WP[q * 3 + 2] = p[2] - 0.006; WN[q * 3] = n[0]; WN[q * 3 + 1] = n[1]; WN[q * 3 + 2] = n[2]; }
    }
  }
  r.upload(r.tube); r.upload(r.web);
}
