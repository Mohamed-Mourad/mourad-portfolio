/*
  The striation-lines pass: the mask is engraved into vertical hairlines whose width follows
  tone, coloured from a five-stop ramp, with a soft bloom sampled from the mask's mip chain.
  Two variants, exactly as the prototypes have them:
  - "glow"   (butterfly): lines and bloom over a transparent ground.
  - "ground" (spider, octopus): the engraving is opaque over a ground colour (uBg) where the mask
             has coverage, so solids hide what is drawn behind them; the bloom is weighted by
             saturation.
  One addition (05-creatures-in-cards.md): uOrigin, the device-pixel x the line phase is
  measured from. 0 in stage mode (as in the prototypes); the canvas centre in card mode, so the
  still and the live canvas put every line in the same place at any width.
*/
import { fullScreenTriangle, program, type MaskTarget, type Program } from "./gl";

export const VS_QUAD = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=p*0.5+0.5; gl_Position=vec4(p,0.,1.); }`;

const HEAD = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D uMask; uniform float uSpacing, uBloom, uBloomLod, uOrigin; uniform vec3 uInk, uBg; uniform vec3 uRamp[5];
vec3 ramp(float x){ x=clamp(x,0.,1.)*4.; int i=int(min(floor(x),3.)); return mix(uRamp[i],uRamp[i+1],smoothstep(0.,1.,x-float(i))); }
`;

const FS_GLOW = `${HEAD}
void main(){ vec4 m=texture(uMask,uv);
  vec4 bl=textureLod(uMask,uv,uBloomLod); vec3 bloom=mix(uInk,ramp(bl.g),bl.b)*pow(bl.r,2.)*bl.a*uBloom;
  if(m.a<0.004){ o=vec4(bloom,max(bloom.r,max(bloom.g,bloom.b))); return; }
  float t=pow(clamp(m.r,0.,1.),0.9);
  float d=abs(fract((gl_FragCoord.x-uOrigin)/uSpacing)-0.5)*uSpacing;
  float line=clamp(mix(0.14,0.44*uSpacing,t)-d+0.5,0.,1.)*mix(0.35,1.,t);
  float glow=exp(-pow(d/(0.55*uSpacing),2.))*t*t*0.25;
  vec3 col=mix(uInk,ramp(m.g),m.b)*mix(0.95,1.2,t);
  float i=(line+glow)*m.a; vec3 c=col*i+bloom; o=vec4(min(c,vec3(1.)),min(1.,max(i,max(bloom.r,max(bloom.g,bloom.b))))); }`;

const FS_GROUND = `${HEAD}
void main(){ vec4 m=texture(uMask,uv);
  vec4 bl=textureLod(uMask,uv,uBloomLod); vec3 bloom=mix(uInk,ramp(bl.g),bl.b)*pow(bl.r,2.)*bl.a*uBloom*bl.b;
  if(m.a<0.004){ o=vec4(bloom,max(bloom.r,max(bloom.g,bloom.b))); return; }
  float t=pow(clamp(m.r,0.,1.),0.9), d=abs(fract((gl_FragCoord.x-uOrigin)/uSpacing)-0.5)*uSpacing;
  float line=clamp(mix(0.14,0.44*uSpacing,t)-d+0.5,0.,1.)*mix(0.35,1.,t), glow=exp(-pow(d/(0.55*uSpacing),2.))*t*t*0.25;
  vec3 col=mix(uInk,ramp(m.g),m.b)*mix(0.95,1.2,t); float i=clamp(line+glow,0.,1.);
  vec3 c=mix(uBg,col,i)*m.a+bloom; float bm=max(bloom.r,max(bloom.g,bloom.b)); o=vec4(min(c,vec3(1.)),min(1.,max(m.a,bm))); }`;

export type LinesVariant = "glow" | "ground";

export type LinesParams = {
  spacing: number;
  bloom: number;
  bloomLod: number;
  /** Device-pixel x the line phase is measured from. */
  origin: number;
  ink: readonly number[];
  /** Ground colour (variant "ground" only). */
  bg?: readonly number[];
  /** Five RGB stops, flattened (15 numbers). */
  ramp: Float32Array;
};

export class LinesPass {
  readonly prog: Program;
  private vao: WebGLVertexArrayObject;
  constructor(
    private gl: WebGL2RenderingContext,
    variant: LinesVariant,
  ) {
    this.prog = program(gl, VS_QUAD, variant === "glow" ? FS_GLOW : FS_GROUND);
    this.vao = fullScreenTriangle(gl, this.prog.p);
  }
  /** Frees the program and the triangle's vertex array. */
  dispose() {
    this.gl.deleteProgram(this.prog.p);
    this.gl.deleteVertexArray(this.vao);
  }

  /** Engraves the mask into the default framebuffer, which it clears first. */
  draw(mask: MaskTarget, canvas: HTMLCanvasElement, params: LinesParams) {
    const gl = this.gl;
    const u = this.prog.u;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.prog.p);
    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, mask.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(u.uMask ?? null, 0);
    gl.uniform1f(u.uSpacing ?? null, params.spacing);
    gl.uniform1f(u.uBloom ?? null, params.bloom);
    gl.uniform1f(u.uBloomLod ?? null, params.bloomLod);
    gl.uniform1f(u.uOrigin ?? null, params.origin);
    gl.uniform3fv(u.uInk ?? null, params.ink);
    if (params.bg) gl.uniform3fv(u.uBg ?? null, params.bg);
    gl.uniform3fv(u.uRamp ?? null, params.ramp);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
