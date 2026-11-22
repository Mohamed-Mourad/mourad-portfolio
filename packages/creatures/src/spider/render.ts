/*
  The spider's renderer, ported from experiments/creatures/spider/index.html (class Renderer):
  engraved solids into the mask (with depth), then the striation lines, opaque over the ground.
*/
import { MaskTarget, program, type Program } from "../engine/gl";
import { LinesPass, type LinesParams } from "../engine/lines";
import { M4, type Mat4 } from "../engine/math";
import { BAY } from "./web";

const VS_SOLID = `#version 300 es
in vec3 aPos; in vec3 aNor; uniform mat4 uVP, uModel; uniform vec3 uScale, uOff; out vec3 vWP, vN, vL;
void main(){ vec3 p=aPos*uScale+uOff; vec4 w=uModel*vec4(p,1.); vWP=w.xyz; vN=normalize(mat3(uModel)*(aNor/uScale)); vL=aPos; gl_Position=uVP*w; }`;
const FS_SOLID = `#version 300 es
precision highp float; in vec3 vWP, vN, vL; out vec4 o;
uniform vec3 uCam, uLight; uniform float uTone, uSat, uRamp, uPattern;
void main(){ vec3 N=normalize(vN), V=normalize(uCam-vWP), L=normalize(uLight);
  float lam=max(dot(N,L),0.), ndv=max(dot(N,V),0.), spec=pow(max(dot(N,normalize(L+V)),0.),22.);
  float tone=uTone*(0.4+0.6*lam)+spec*0.14*uTone, ramp=uRamp+(1.-ndv)*0.12, sat=uSat;
  if(uPattern>0.5){ // garden-spider abdomen, stylised: chevron bands, pale shoulders
    float ch=vL.y*1.1+abs(vL.x)*0.75; float band=step(0.52,fract(ch*2.1+0.35));
    band=max(band,smoothstep(0.55,0.75,vL.y)*step(0.45,abs(vL.x)));
    tone=mix(0.26,0.98,band)*(0.5+0.5*lam)+spec*0.3; ramp=mix(0.18,0.62,band)+(1.-ndv)*0.14+spec*0.2; sat=mix(0.5,1.,band); }
  if(uPattern>1.5){ // leg segment, banded yellow at its far joint
    float band=smoothstep(0.42,0.62,vL.y);
    tone=mix(uTone,0.96,band)*(0.42+0.58*lam)+spec*0.45; ramp=mix(0.3,0.62,band)+(1.-ndv)*0.12+spec*0.2; sat=mix(0.16,1.,band); }
  o=vec4(clamp(tone,0.,1.),clamp(ramp,0.,1.),sat,1.); }`;

export type Item = { mesh: "cube" | "sphere"; model: Mat4; scale: readonly number[]; off?: readonly number[]; tone: number; sat?: number; ramp?: number; pattern?: number };

export const STRUCTURE: Item[] = [
  { mesh: "cube", model: M4.T(0, 0.05, -0.06), scale: [1.75, 0.95, 0.06], tone: 0.24 },
  { mesh: "cube", model: M4.T(-BAY.col, 0, 1.02), scale: [BAY.colHalf, 0.07, 1.02], tone: 0.4 },
  { mesh: "cube", model: M4.T(BAY.col, 0, 1.02), scale: [BAY.colHalf, 0.07, 1.02], tone: 0.4 },
  { mesh: "cube", model: M4.T(0, 0, 1.97), scale: [1.42, 0.075, 0.07], tone: 0.34 },
];

type Mesh = { v: WebGLVertexArrayObject; count: number };

export class Renderer {
  readonly gl: WebGL2RenderingContext;
  private pS: Program;
  private lines: LinesPass;
  private mask: MaskTarget;
  private cube: Mesh;
  private sphere: Mesh;
  private buffers: WebGLBuffer[] = [];
  private vaos: WebGLVertexArrayObject[] = [];

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.pS = program(gl, VS_SOLID, FS_SOLID);
    this.lines = new LinesPass(gl, "ground");
    this.mask = new MaskTarget(gl);
    // unit cube with face normals, unit sphere
    const cp: number[] = [], cn: number[] = [], ci: number[] = [];
    for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]] as const) {
      const b = cp.length / 3, u = (ax + 1) % 3, v = (ax + 2) % 3;
      for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { const p = [0, 0, 0]; p[ax] = s; p[u] = a; p[v] = c; cp.push(...p); const n = [0, 0, 0]; n[ax] = s; cn.push(...n); }
      ci.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    this.cube = this.mesh(cp, cn, ci);
    const sp: number[] = [], si: number[] = [], SL = 20, ST = 14;
    for (let a = 0; a <= ST; a++) { const th = (a / ST) * Math.PI; for (let b = 0; b <= SL; b++) { const ph = (b / SL) * 2 * Math.PI; sp.push(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)); } }
    for (let a = 0; a < ST; a++) for (let b = 0; b < SL; b++) { const i0 = a * (SL + 1) + b; si.push(i0, i0 + SL + 1, i0 + 1, i0 + 1, i0 + SL + 1, i0 + SL + 2); }
    this.sphere = this.mesh(sp, sp, si);
  }
  private mesh(p: number[], n: number[], idx: number[]): Mesh {
    const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v); this.vaos.push(v);
    for (const [name, data] of [["aPos", p], ["aNor", n]] as const) {
      const b = gl.createBuffer(); this.buffers.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      const l = gl.getAttribLocation(this.pS.p, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0);
    }
    const e = gl.createBuffer(); this.buffers.push(e); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.bindVertexArray(null); return { v, count: idx.length };
  }
  draw(scene: { VP: Mat4; cam: readonly number[]; items: Item[]; light: readonly number[]; fw: number; fh: number }, canvas: HTMLCanvasElement, lines: LinesParams) {
    const gl = this.gl, { VP, cam, items, light, fw, fh } = scene; this.mask.ensure(fw, fh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.mask.fbo); gl.viewport(0, 0, fw, fh);
    gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    const S = this.pS, u = S.u; gl.useProgram(S.p);
    gl.uniformMatrix4fv(u.uVP ?? null, false, VP); gl.uniform3fv(u.uCam ?? null, cam); gl.uniform3fv(u.uLight ?? null, light);
    for (const it of items) {
      const m = it.mesh === "cube" ? this.cube : this.sphere; gl.bindVertexArray(m.v);
      gl.uniformMatrix4fv(u.uModel ?? null, false, it.model); gl.uniform3fv(u.uScale ?? null, it.scale); gl.uniform3fv(u.uOff ?? null, it.off || [0, 0, 0]);
      gl.uniform1f(u.uTone ?? null, it.tone); gl.uniform1f(u.uSat ?? null, it.sat || 0); gl.uniform1f(u.uRamp ?? null, it.ramp || 0); gl.uniform1f(u.uPattern ?? null, it.pattern || 0);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    }
    gl.disable(gl.CULL_FACE);
    this.lines.draw(this.mask, canvas, lines);
  }
  dispose() {
    const gl = this.gl;
    this.mask.dispose();
    for (const b of this.buffers) gl.deleteBuffer(b);
    for (const v of this.vaos) gl.deleteVertexArray(v);
    gl.deleteProgram(this.pS.p);
    gl.deleteProgram(this.lines.prog.p);
    this.buffers = [];
    this.vaos = [];
  }
}
