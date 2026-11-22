/*
  The butterfly's renderer, ported from experiments/creatures/butterfly/index.html (class
  Renderer). Mask pass (plate, planar shadows, lit wings and body, with depth) into a MaskTarget,
  then the shared "glow" striation pass. Shaders are the prototype's, line for line.
*/
import { MaskTarget, hex, program, type Program } from "../engine/gl";
import { LinesPass, VS_QUAD } from "../engine/lines";
import { clamp, type Mat4, type Vec3 } from "../engine/math";
import { BODY, WING, paintWing, type WingKind } from "./anatomy";
import { REST_Z, type Butterfly } from "./sim";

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
precision highp float; in vec2 vTex; in vec3 vWP; in vec3 vN; out vec4 o;
uniform sampler2D uPat; uniform vec3 uCam, uLight; uniform float uLightAmt, uFlash, uShadow, uShadowA;
void main(){ vec4 t=texture(uPat,vTex); if(t.a<0.5) discard;
  if(uShadow>0.5){ o=vec4(0.,0.,0.,uShadowA); return; }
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
precision highp float; in vec3 vWP, vN, vL; out vec4 o;
uniform vec3 uCam, uLight; uniform float uTone, uStripe, uLightAmt, uShadow, uShadowA;
void main(){ if(uShadow>0.5){ o=vec4(0.,0.,0.,uShadowA); return; }
  vec3 N=normalize(vN), V=normalize(uCam-vWP), L=normalize(uLight-vWP);
  float lam=max(dot(N,L),0.), spec=pow(max(dot(N,normalize(L+V)),0.),16.)*uLightAmt, rim=pow(1.-max(dot(N,V),0.),2.);
  float tone=uTone*mix(0.6,1.,mix(0.6,lam,uLightAmt))+spec*0.18+rim*0.08;
  o=vec4(clamp(tone,0.,1.),0.22+rim*0.15,0.42,1.); }`;
const FS_PLATE = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform float uAspect, uPlate, uFade;
void main(){ vec2 q=(uv-vec2(0.5,0.47))*vec2(uAspect,1.); float r=length(q);
  float f=1.-smoothstep(0.1,0.75,r); o=vec4(uPlate*f,0.,0.,mix(1.,f,uFade)); }`;

/** The Studio ramp. Its middle stop (the prototype's #ff5a47) is the --studio accent. */
const RAMP_STOPS = ["#5a1650", "#c2265a", null, "#ff9a52", "#ffe0b0"] as const;

export type Scene = {
  b: Butterfly;
  VP: Mat4;
  cam: Vec3;
  light: Vec3;
  sunDir: Vec3;
  lightAmt: number;
  fw: number;
  fh: number;
  spacing: number;
  plate: number;
  /** Card mode: the plate's field of lines fades out with its tone, so it has no rectangular edge (05). */
  plateFade: number;
  bloomLod: number;
  origin: number;
  aspect: number;
};

const U = (pr: Program, name: string) => pr.u[name] ?? null;

export class Renderer {
  private pWing: Program;
  private pBody: Program;
  private pPlate: Program;
  private lines: LinesPass;
  private quad: WebGLVertexArrayObject;
  private sphere: WebGLVertexArrayObject;
  private sphereCount: number;
  private wingVAO: Record<WingKind, WebGLVertexArrayObject>;
  private wingCount: number;
  private tex: Record<WingKind, WebGLTexture | null>;
  private mask: MaskTarget;
  private buffers: WebGLBuffer[] = [];
  private vaos: WebGLVertexArrayObject[] = [];
  private ink: Vec3;
  private ramp: Float32Array;

  constructor(
    private gl: WebGL2RenderingContext,
    private canvas: HTMLCanvasElement,
    rand: () => number,
    palette: { ink: Vec3; accent: Vec3 },
  ) {
    this.ink = palette.ink;
    this.ramp = new Float32Array(RAMP_STOPS.flatMap((h) => (h ? hex(h) : palette.accent)));
    this.pWing = program(gl, VS_WING, FS_WING);
    this.pBody = program(gl, VS_BODY, FS_BODY);
    this.pPlate = program(gl, VS_QUAD, FS_PLATE);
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
      wingVAO[kind] = this.vao(this.pWing.p, "aUV", data, 2, new Uint16Array(idx));
    }
    this.wingVAO = wingVAO;
    this.wingCount = idx.length;
    // unit sphere
    const sp: number[] = [], si: number[] = [], SL = 18, ST = 12;
    for (let a = 0; a <= ST; a++) { const th = (a / ST) * Math.PI; for (let b = 0; b <= SL; b++) { const ph = (b / SL) * 2 * Math.PI; sp.push(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)); } }
    for (let a = 0; a < ST; a++) for (let b = 0; b < SL; b++) { const i0 = a * (SL + 1) + b; si.push(i0, i0 + SL + 1, i0 + 1, i0 + 1, i0 + SL + 1, i0 + SL + 2); }
    this.sphere = this.vao(this.pBody.p, "aPos", new Float32Array(sp), 3, new Uint16Array(si));
    this.sphereCount = si.length;
    this.quad = this.vao(this.pPlate.p, "p", new Float32Array([-1, -1, 3, -1, -1, 3]), 2, null);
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
    this.mask = new MaskTarget(gl);
  }

  private vao(p: WebGLProgram, name: string, data: Float32Array, size: number, idx: Uint16Array | null) {
    const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); this.buffers.push(b);
    const l = gl.getAttribLocation(p, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0);
    if (idx) { const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); this.buffers.push(e); }
    gl.bindVertexArray(null); this.vaos.push(v); return v;
  }

  draw(scene: Scene) {
    const gl = this.gl, { b, VP, cam, light, sunDir, lightAmt, fw, fh, spacing, plate, aspect } = scene;
    this.mask.ensure(fw, fh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.mask.fbo); gl.viewport(0, 0, fw, fh);
    gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    // plate: a faint field of the same lines
    gl.useProgram(this.pPlate.p); gl.uniform1f(U(this.pPlate, "uAspect"), aspect); gl.uniform1f(U(this.pPlate, "uPlate"), plate); gl.uniform1f(U(this.pPlate, "uFade"), scene.plateFade);
    gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const B = b.bodyMatrix(); const altitude = b.pos[2] - REST_Z;
    const shadowA = (0.25 + 0.4 * lightAmt) * clamp(1 - altitude * 0.9, 0.2, 1);
    // shadows darken the plate, then the creature draws over them with depth
    for (const pass of ["shadow", "lit"] as const) {
      const sh = pass === "shadow";
      if (sh) { gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); }
      else { gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); }
      // wings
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
      // body: head, thorax, abdomen
      const P = this.pBody; gl.useProgram(P.p); gl.bindVertexArray(this.sphere);
      gl.uniformMatrix4fv(U(P, "uVP"), false, VP); gl.uniformMatrix4fv(U(P, "uBody"), false, B);
      gl.uniform3fv(U(P, "uLight"), light); gl.uniform3fv(U(P, "uSunDir"), sunDir); gl.uniform3fv(U(P, "uCam"), cam); gl.uniform1f(U(P, "uLightAmt"), lightAmt);
      gl.uniform1f(U(P, "uShadow"), sh ? 1 : 0); gl.uniform1f(U(P, "uShadowA"), shadowA);
      for (const [sc, off, tone] of BODY) {
        gl.uniform3fv(U(P, "uScale"), sc); gl.uniform3fv(U(P, "uOff"), off); gl.uniform1f(U(P, "uTone"), tone); gl.uniform1f(U(P, "uStripe"), 0);
        gl.drawElements(gl.TRIANGLES, this.sphereCount, gl.UNSIGNED_SHORT, 0);
      }
    }
    gl.bindVertexArray(null);
    // final: engrave the buffer into vertical lines
    this.lines.draw(this.mask, this.canvas, { spacing, bloom: 0.32, bloomLod: scene.bloomLod, origin: scene.origin, ink: this.ink, ramp: this.ramp });
  }

  destroy() {
    const gl = this.gl;
    for (const p of [this.pWing, this.pBody, this.pPlate]) gl.deleteProgram(p.p);
    this.lines.dispose();
    for (const v of this.vaos) gl.deleteVertexArray(v);
    for (const b of this.buffers) gl.deleteBuffer(b);
    gl.deleteTexture(this.tex.fore);
    gl.deleteTexture(this.tex.hind);
    this.mask.dispose();
  }
}
