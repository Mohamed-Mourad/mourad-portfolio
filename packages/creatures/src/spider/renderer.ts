/*
  The lab's renderer, ported from experiments/creatures/worlds/spider/index.html (class Renderer):
  a shadow map from the bench lamp (depth only, 1024², 5×5 PCF), the engraved machine parts into
  the mask with depth, then the striation lines ("ground" variant: opaque over the ground where
  the mask has coverage). Changes for the card (06-creature-worlds.md, section 1):
  - the mask carries the creature flag (location 1): 1 for the spider's own parts and the LED it
    carries, 0 for the world, so the text limiter leaves the spider alone;
  - with uFall on (card mode), the bench lamp's light falls off up the wall (tone) and toward the
    ends of the lab (coverage, so the engraving fades to the ground colour rather than stopping);
  - each part may carry a coverage (uAlpha): the card's faint wall and the floor under the bench.
*/
import { MaskTarget, program, type Program } from "../engine/gl";
import { LinesPass, type LinesParams } from "../engine/lines";
import { v3, type Mat4 } from "../engine/math";
import { BOARD, LAMP, frame } from "./world";

const ATTRIBS = ["aPos", "aNor", "aUV"] as const;
const VS_SOLID = `#version 300 es
in vec3 aPos; in vec3 aNor; in vec2 aUV; uniform mat4 uVP, uModel; uniform vec3 uScale; out vec3 vWP, vN, vL; out vec2 vUV;
void main(){ vec4 w=uModel*vec4(aPos*uScale,1.); vWP=w.xyz; vN=normalize(mat3(uModel)*(aNor/uScale)); vL=aPos; vUV=aUV; gl_Position=uVP*w; }`;
const FS_DEPTH = `#version 300 es
precision highp float; out vec4 o; void main(){ o=vec4(1.); }`;
const f = (x: number) => x.toFixed(3);
// patterns: 0 paint, 1 metal, 2 plated paint, 3 lens, 4 light, 5 cutting mat, 6 breadboard, 7 rubber, 8 battery pack, 9 charging coil
const FS_SOLID = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vWP, vN, vL; in vec2 vUV; layout(location=0) out vec4 o; layout(location=1) out vec4 oFlag;
uniform vec3 uCam, uLight, uKey; uniform float uTone, uSat, uRamp, uPattern, uGlow, uClock; uniform mat4 uLVP; uniform sampler2DShadow uShadow;
uniform float uFlag, uAlpha, uFall, uFront; uniform vec2 uFadeX;
float h3(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec3 bump(vec3 N, float h, float k){ vec3 dx=dFdx(vWP), dy=dFdy(vWP); float hx=dFdx(h), hy=dFdy(h);
  vec3 r1=cross(dy,N), r2=cross(N,dx); float det=dot(dx,r1); vec3 g=sign(det)*(hx*r1+hy*r2); return normalize(abs(det)*N-k*g); }
// soft shadow from the bench lamp above (5x5 PCF)
float shade(float soft){ vec4 lp=uLVP*vec4(vWP,1.); vec3 q=lp.xyz/lp.w*0.5+0.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) return 1.;
  float s=0., ts=soft/1024.; for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++) s+=texture(uShadow,vec3(q.xy+vec2(i,j)*ts,q.z-0.002)); return s/25.; }
float grid(float x, float w){ float f=abs(fract(x)-0.5); return 1.-smoothstep(0.5-w-fwidth(x),0.5-w+fwidth(x),f); }
void main(){ vec3 N=normalize(vN), V=normalize(uCam-vWP); if(dot(N,V)<0.) N=-N;
  int P=int(uPattern+0.5); float glow=0., edge=0.;
  if(P==2){ vec3 q=normalize(vL); vec2 g=vec2(atan(q.y,q.x)*0.955,asin(clamp(q.z,-1.,1.))*1.27); vec2 f=abs(fract(g)-0.5);
    edge=1.-smoothstep(0.,0.03+fwidth(g.x),min(0.5-f.x,0.5-f.y)); float riv=1.-smoothstep(0.035,0.06,length(f-vec2(0.38)));
    N=bump(N,-edge*0.8+riv*0.5,0.0035); }
  if(P==8){ float rib=0.5+0.5*sin(vL.y*26.); N=bump(N,rib*0.5,0.003); }
  float ndv=max(dot(N,V),0.), sh=shade(P==5||P==6?2.4:1.4);
  vec3 Lk=normalize(uKey), Lf=normalize(uLight), Lr=normalize(vec3(-0.3,0.9,0.35));
  float dk=max(dot(N,Lk),0.)*mix(0.2,1.,sh), df=max(dot(N,Lf),0.), rim=pow(1.-ndv,3.)*clamp(dot(N,Lr)+0.4,0.,1.);
  float lam=0.12+dk*0.82+df*0.3;
  float gloss=P==1?90.:P==7?8.:P==3?140.:44., specK=pow(max(dot(N,normalize(Lk+V)),0.),gloss)*sh, specF=pow(max(dot(N,normalize(Lf+V)),0.),gloss*0.7);
  float spec=specK*(P==7?0.12:P==1?1.2:0.75)+specF*0.35, sheen=pow(max(dot(N,normalize(Lk+V)),0.),6.)*sh*(P==1?0.25:0.08);
  float tone=uTone*lam+spec*0.6+sheen+rim*0.35*uTone, ramp=uRamp+(1.-ndv)*0.1+spec*0.2, sat=uSat;
  if(P==1){ float br=vn(vec3(vUV.x*3.,vUV.y*160.,0.))*0.12; tone=uTone*(0.55*lam+0.1+br)+spec+sheen+rim*0.4; ramp=0.62+spec*0.3; sat=0.; }
  if(P==2){ tone*=1.-edge*0.55; }
  if(P==3){ vec3 q=normalize(vL); float core=smoothstep(0.55,0.92,q.y), ring=smoothstep(0.012,0.,abs(q.y-0.7));
    tone=0.06+specK*1.6+specF*0.6+rim*0.3; ramp=0.2; sat=0.2; glow=uGlow*(core*0.9+ring*0.5); }
  if(P==4){ glow=uGlow; }
  if(P==5){ vec2 g=vWP.xy*10.; float l=max(grid(g.x,0.03),grid(g.y,0.03))*0.5+max(grid(g.x*0.2,0.012),grid(g.y*0.2,0.012))*0.5, top=step(0.7,N.z);
    float spk=vn(vWP*90.)*0.08; tone=uTone*(0.78+spk)*(0.22+0.78*sh)*(1.-0.38*l*top)+specK*0.12; ramp=0.5; sat=0.;
    tone*=mix(1.,uFront,step(0.7,-N.y)); }
  if(P==6){ float top=step(0.7,N.z); vec2 g=vWP.xy*40.; float hole=(1.-smoothstep(0.16,0.26,length(fract(g)-0.5)))*top;
    float rail=top*(1.-smoothstep(0.004,0.007,abs(abs(vWP.y-(${f(BOARD.c[1])}))-0.088)));
    tone=uTone*lam*(0.2+0.8*sh)*(1.-0.7*hole)+specK*0.2; ramp=0.75; sat=rail*0.9; tone=mix(tone,0.75*lam,rail*0.6); }
  if(P==7){ tone=uTone*lam+specK*0.08+rim*0.12; ramp=0.3; sat=0.; }
  if(P==8){ vec3 q=vL; float strip=step(0.62,q.z)*step(abs(q.x),0.28)*step(abs(q.y),0.8), seg=step(0.18,abs(fract(q.y*5.)-0.5)*2.), lev=step((q.y*0.625+0.5),uGlow);
    glow=strip*seg*mix(0.12,1.,lev); tone*=1.-strip*0.5; }
  if(P==9){ float top=step(0.7,N.z), r=length(vL.xz); float coil=(1.-smoothstep(0.08,0.2,abs(fract(r*7.)-0.5)*2.))*step(r,0.85)*top;
    glow=coil*uGlow*(0.75+0.25*sin(uClock*5.-r*9.)); tone=uTone*lam*(0.3+0.7*sh); }
  if(glow>0.){ tone=mix(tone,1.,clamp(glow,0.,1.)); ramp=mix(ramp,0.74,glow); sat=mix(sat,1.,glow); }
  // card: the bench lamp falls off up the wall (tone) and toward the lab's ends (coverage, to the ground colour)
  float fz=1.-${f(LAMP.zDrop)}*smoothstep(${f(LAMP.z0)},${f(LAMP.z1)},vWP.z), fx=1.-smoothstep(uFadeX.x,uFadeX.y,abs(vWP.x));
  // the lamp lights the centre of the bench: along it the tone falls to xKeep between x0 and x1 (the engraving stays, thinner)
  float lx=1.-${f(1 - LAMP.xKeep)}*smoothstep(${f(LAMP.x0)},${f(LAMP.x1)},abs(vWP.x));
  tone*=mix(1.,fz*lx,uFall);
  o=vec4(clamp(tone,0.,1.),clamp(ramp,0.,1.),clamp(sat,0.,1.),uAlpha*mix(1.,fx,uFall)); oFlag=vec4(uFlag,0.,0.,1.); }`;

export type MeshName = "cube" | "sphere" | "cyl";
export type Item = {
  mesh: MeshName; model: Mat4; scale: readonly number[]; tone: number; sat?: number; ramp?: number; pattern?: number; glow?: number;
  /** False: not drawn into the shadow map. */
  cast?: boolean;
  /** The spider's own part (or the LED it carries): exempt from the text limiter. */
  flag?: boolean;
  /** Coverage in the mask (1 = opaque engraving). */
  alpha?: number;
  /** The bench's front face tone (card: BENCH_FRONT). */
  front?: number;
  /** Card: |x| over which the lamp's falloff fades the part's coverage out. */
  fade?: readonly [number, number];
};
export type Scene = { VP: Mat4; cam: readonly number[]; items: Item[]; light: readonly number[]; key: readonly number[]; LVP: Mat4; clock: number; fw: number; fh: number; fall: boolean };

type Mesh = { v: WebGLVertexArrayObject; count: number };
const SM = 1024;

export class Renderer {
  private gl: WebGL2RenderingContext;
  private pS: Program;
  private pD: Program;
  private lines: LinesPass;
  private mask: MaskTarget;
  private sdepth: WebGLTexture | null;
  private sfbo: WebGLFramebuffer | null;
  private meshes: Record<MeshName, Mesh>;
  private buffers: WebGLBuffer[] = [];
  private vaos: WebGLVertexArrayObject[] = [];

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.pS = program(gl, VS_SOLID, FS_SOLID, ATTRIBS);
    this.pD = program(gl, VS_SOLID, FS_DEPTH, ATTRIBS);
    this.lines = new LinesPass(gl, "ground");
    this.mask = new MaskTarget(gl, true);
    this.sdepth = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.sdepth); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.sfbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sfbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.sdepth, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // unit cube with face normals
    const cp: number[] = [], cn: number[] = [], ci: number[] = [];
    for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]] as const) {
      const b = cp.length / 3, u = (ax + 1) % 3, v = (ax + 2) % 3;
      for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { const p = [0, 0, 0]; p[ax] = s; p[u] = a; p[v] = c; cp.push(...p); const n = [0, 0, 0]; n[ax] = s; cn.push(...n); }
      ci.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    // unit sphere, poles on local y: a lens looks along y
    const sp: number[] = [], si: number[] = [], SL = 22, ST = 16;
    for (let a = 0; a <= ST; a++) { const th = (a / ST) * Math.PI; for (let b = 0; b <= SL; b++) { const ph = (b / SL) * 2 * Math.PI; sp.push(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)); } }
    for (let a = 0; a < ST; a++) for (let b = 0; b < SL; b++) { const i0 = a * (SL + 1) + b; si.push(i0, i0 + SL + 1, i0 + 1, i0 + 1, i0 + SL + 1, i0 + SL + 2); }
    // a capped cylinder along local y
    const yp: number[] = [], yn: number[] = [], yu: number[] = [], yi: number[] = [], M = 18;
    for (let j = 0; j <= M; j++) { const a = (j / M) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); yp.push(c, -1, s, c, 1, s); yn.push(c, 0, s, c, 0, s); yu.push(j / M, 0, j / M, 1); }
    for (let j = 0; j < M; j++) { const i = j * 2; yi.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
    for (const y of [-1, 1]) {
      const b = yp.length / 3; yp.push(0, y, 0); yn.push(0, y, 0); yu.push(0.5, 0.5);
      for (let j = 0; j <= M; j++) { const a = (j / M) * 2 * Math.PI; yp.push(Math.cos(a), y, Math.sin(a)); yn.push(0, y, 0); yu.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5); }
      for (let j = 0; j < M; j++) yi.push(b, b + 1 + j, b + 2 + j);
    }
    this.meshes = { cube: this.mesh(cp, cn, null, ci), sphere: this.mesh(sp, sp, null, si), cyl: this.mesh(yp, yn, yu, yi) };
  }
  private mesh(p: number[], n: number[], uv: number[] | null, idx: number[]): Mesh {
    const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v); this.vaos.push(v);
    for (const [i, data, size] of [[0, p, 3], [1, n, 3], [2, uv, 2]] as const) {
      if (!data) { gl.disableVertexAttribArray(i); gl.vertexAttrib2f(i, 0, 0); continue; }
      const b = gl.createBuffer(); this.buffers.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0);
    }
    const e = gl.createBuffer(); this.buffers.push(e); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.bindVertexArray(null); return { v, count: idx.length };
  }
  draw(scene: Scene, canvas: HTMLCanvasElement, lines: LinesParams) {
    const gl = this.gl, { VP, cam, items, light, key, LVP, clock, fw, fh, fall } = scene;
    this.mask.ensure(fw, fh);
    // the lamp's shadow map
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sfbo); gl.viewport(0, 0, SM, SM); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    const D = this.pD; gl.useProgram(D.p); gl.uniformMatrix4fv(D.u.uVP ?? null, false, LVP);
    for (const it of items) {
      if (it.cast === false) continue; const m = this.meshes[it.mesh]; gl.bindVertexArray(m.v);
      gl.uniformMatrix4fv(D.u.uModel ?? null, false, it.model); gl.uniform3fv(D.u.uScale ?? null, it.scale); gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // the parts, into the mask
    this.mask.begin();
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    const S = this.pS, u = S.u; gl.useProgram(S.p);
    gl.uniformMatrix4fv(u.uVP ?? null, false, VP); gl.uniform3fv(u.uCam ?? null, cam); gl.uniform3fv(u.uLight ?? null, light); gl.uniform3fv(u.uKey ?? null, key); gl.uniformMatrix4fv(u.uLVP ?? null, false, LVP);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.sdepth); gl.uniform1i(u.uShadow ?? null, 1); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(u.uClock ?? null, clock);
    gl.uniform1f(u.uFall ?? null, fall ? 1 : 0);
    for (const it of items) {
      const m = this.meshes[it.mesh]; gl.bindVertexArray(m.v);
      gl.uniformMatrix4fv(u.uModel ?? null, false, it.model); gl.uniform3fv(u.uScale ?? null, it.scale);
      gl.uniform1f(u.uTone ?? null, it.tone); gl.uniform1f(u.uSat ?? null, it.sat || 0); gl.uniform1f(u.uRamp ?? null, it.ramp ?? 0.5); gl.uniform1f(u.uPattern ?? null, it.pattern || 0); gl.uniform1f(u.uGlow ?? null, it.glow || 0);
      gl.uniform1f(u.uFlag ?? null, it.flag ? 1 : 0); gl.uniform1f(u.uAlpha ?? null, it.alpha ?? 1); gl.uniform1f(u.uFront ?? null, it.front ?? 1);
      const fd = it.fade ?? DEFAULT_FADE; gl.uniform2f(u.uFadeX ?? null, fd[0], fd[1]);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    }
    gl.bindVertexArray(null);
    this.lines.draw(this.mask, canvas, lines);
  }
  dispose() {
    const gl = this.gl;
    this.mask.dispose();
    this.lines.dispose();
    for (const b of this.buffers) gl.deleteBuffer(b);
    for (const v of this.vaos) gl.deleteVertexArray(v);
    gl.deleteProgram(this.pS.p);
    gl.deleteProgram(this.pD.p);
    gl.deleteTexture(this.sdepth);
    gl.deleteFramebuffer(this.sfbo);
    this.buffers = [];
    this.vaos = [];
  }
}

const DEFAULT_FADE = [LAMP.end0, LAMP.end1] as const;

// parts between two points: a beam (box) or a rod (cylinder), and a cylinder about an axis
type Extra = Partial<Omit<Item, "mesh" | "model" | "scale">> & { tone: number };
export function beam(P0: readonly number[], P1: readonly number[], w: number, h: number, up: readonly number[], extra: Extra): Item {
  const d = v3.sub(P1, P0), L = v3.len(d) || 1e-6, y = v3.scale(d, 1 / L); let x = v3.cross(y, up); if (v3.len(x) < 1e-4) x = v3.cross(y, [1, 0, 0]);
  return { mesh: "cube", model: frame(v3.lerp(P0, P1, 0.5), v3.norm(x), y), scale: [w / 2, L / 2, h / 2], ...extra };
}
export function rod(P0: readonly number[], P1: readonly number[], r: number, extra: Extra): Item {
  const d = v3.sub(P1, P0), L = v3.len(d) || 1e-6, y = v3.scale(d, 1 / L); let x = v3.cross(y, [0, 0, 1]); if (v3.len(x) < 1e-4) x = [1, 0, 0];
  return { mesh: "cyl", model: frame(v3.lerp(P0, P1, 0.5), v3.norm(x), y), scale: [r, L / 2, r], ...extra };
}
export function drum(c: readonly number[], axis: readonly number[], r: number, half: number, extra: Extra): Item {
  return rod(v3.sub(c, v3.scale(axis, half)), v3.add(c, v3.scale(axis, half)), r, extra);
}
