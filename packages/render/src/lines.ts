/*
  The striation-lines pass: the mask is engraved into vertical hairlines whose width follows
  tone, coloured from a five-stop ramp, with a soft bloom sampled from the mask's mip chain.
  Two variants:
  - "glow":   lines and bloom over a transparent ground.
  - "ground": the engraving is opaque over a ground colour (uBg) where the mask has coverage, so
              solids hide what is drawn behind them; the bloom is weighted by saturation.
  uOrigin is the device-pixel x the line phase is measured from: 0 for a free-standing canvas,
  the canvas centre in a card, so a still and the live canvas put every line in the same place at
  any width.
  Line weight (LinesParams.weight): the mask's g channel carries a weight instead of a ramp
  position. 0.5 is the normal line; lower is thinner and brighter (a projected, "lighter" subject
  beside a solid one), down to 0.45 of the width and 1.4 of the brightness at 0. The ramp is then
  read at its middle stop.
  The text limiter: up to three boxes (in device px) each carry a luminance cap; pixels under a
  box (plus a soft edge) are brought under the cap with a soft knee. Pixels the subject drew (the
  mask's flag attachment) are exempt. With no boxes it does nothing.
*/
import { fullScreenTriangle, program, type MaskTarget, type Program } from "./gl";

export const VS_QUAD = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=p*0.5+0.5; gl_Position=vec4(p,0.,1.); }`;

const HEAD = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D uMask; uniform float uSpacing, uBloom, uBloomLod, uOrigin, uMaxW; uniform int uWeight; uniform vec3 uInk, uBg; uniform vec3 uRamp[5];
float wW(float g){ return uWeight==1 ? mix(0.45,1.,clamp(g*2.,0.,1.)) : 1.; }
float wB(float g){ return uWeight==1 ? mix(1.4,1.,clamp(g*2.,0.,1.)) : 1.; }
float rp(float g){ return uWeight==1 ? 0.5 : g; }
vec3 ramp(float x){ x=clamp(x,0.,1.)*4.; int i=int(min(floor(x),3.)); return mix(uRamp[i],uRamp[i+1],smoothstep(0.,1.,x-float(i))); }
uniform sampler2D uFlag; uniform int uHasFlag, uCaps; uniform vec4 uCapBox[3]; uniform float uCap[3], uCapSoft;
vec3 limit(vec3 c){
  if(uCaps==0) return c;
  if(uHasFlag==1 && texture(uFlag,uv).r>0.5) return c;
  vec3 cc=clamp(c,0.,1.); vec3 lin=mix(cc/12.92,pow((cc+0.055)/1.055,vec3(2.4)),step(0.04045,cc)); float Y=dot(lin,vec3(0.2126,0.7152,0.0722)); float k=1.;
  for(int i=0;i<3;i++){ if(i>=uCaps) break; vec4 b=uCapBox[i];
    vec2 d=max(b.xy-gl_FragCoord.xy,gl_FragCoord.xy-b.zw); float e=max(d.x,d.y); float w=1.-smoothstep(0.,uCapSoft,e);
    if(w<=0.) continue; float cap=uCap[i], knee=0.6*cap;
    float Yl=Y<knee?Y:knee+(cap-knee)*(1.-exp(-(Y-knee)/(cap-knee)));
    k=min(k,mix(1.,Yl/max(Y,1e-5),w)); }
  vec3 l2=lin*k; return mix(l2*12.92,1.055*pow(l2,vec3(1./2.4))-0.055,step(0.0031308,l2)); }
`;

const FS_GLOW = `${HEAD}
void main(){ vec4 m=texture(uMask,uv);
  vec4 bl=textureLod(uMask,uv,uBloomLod); vec3 bloom=mix(uInk,ramp(rp(bl.g)),bl.b)*pow(bl.r,2.)*bl.a*uBloom;
  if(m.a<0.004){ o=vec4(bloom,max(bloom.r,max(bloom.g,bloom.b))); return; }
  float t=pow(clamp(m.r,0.,1.),0.9);
  float d=abs(fract((gl_FragCoord.x-uOrigin)/uSpacing)-0.5)*uSpacing;
  float line=clamp(mix(0.14,uMaxW*uSpacing,t)*wW(m.g)-d+0.5,0.,1.)*min(1.,mix(0.35,1.,t)*wB(m.g));
  float glow=exp(-pow(d/(0.55*uSpacing),2.))*t*t*0.25;
  vec3 col=mix(uInk,ramp(rp(m.g)),m.b)*mix(0.95,1.2,t);
  float i=(line+glow)*m.a; vec3 c=col*i+bloom; o=vec4(limit(min(c,vec3(1.))),min(1.,max(i,max(bloom.r,max(bloom.g,bloom.b))))); }`;

const FS_GROUND = `${HEAD}
void main(){ vec4 m=texture(uMask,uv);
  vec4 bl=textureLod(uMask,uv,uBloomLod); vec3 bloom=mix(uInk,ramp(rp(bl.g)),bl.b)*pow(bl.r,2.)*bl.a*uBloom*bl.b;
  if(m.a<0.004){ o=vec4(bloom,max(bloom.r,max(bloom.g,bloom.b))); return; }
  float t=pow(clamp(m.r,0.,1.),0.9), d=abs(fract((gl_FragCoord.x-uOrigin)/uSpacing)-0.5)*uSpacing;
  float line=clamp(mix(0.14,uMaxW*uSpacing,t)*wW(m.g)-d+0.5,0.,1.)*min(1.,mix(0.35,1.,t)*wB(m.g)), glow=exp(-pow(d/(0.55*uSpacing),2.))*t*t*0.25;
  vec3 col=mix(uInk,ramp(rp(m.g)),m.b)*mix(0.95,1.2,t); float i=clamp(line+glow,0.,1.);
  vec3 c=mix(uBg,col,i)*m.a+bloom; float bm=max(bloom.r,max(bloom.g,bloom.b)); o=vec4(limit(min(c,vec3(1.))),min(1.,max(m.a,bm))); }`;

export type LinesVariant = "glow" | "ground";

export type LinesParams = {
  spacing: number;
  bloom: number;
  bloomLod: number;
  /** Device-pixel x the line phase is measured from. */
  origin: number;
  /** A line's half-width at full tone, as a share of the period (the line spans twice this). Default 0.44; the wordmark's bars (2 px of a 4 px period) are 0.25. */
  maxWidth?: number;
  ink: readonly number[];
  /** Ground colour (variant "ground" only). */
  bg?: readonly number[];
  /** The mask's g channel is a line weight (0.5 normal, lower thinner and brighter), not a ramp position. Default false. */
  weight?: boolean;
  /** Five RGB stops, flattened (15 numbers). */
  ramp: Float32Array;
  /** The text limiter's boxes; omit when no text sits over the canvas. */
  caps?: TextCaps | null;
};

/** Up to three boxes in device px, GL convention (x0, y0 from the bottom, x1, y1), each with a luminance cap. */
export type TextCaps = { boxes: Float32Array; caps: Float32Array; count: number; soft: number };

export class LinesPass {
  readonly prog: Program;
  private vao: WebGLVertexArrayObject;
  constructor(
    private gl: WebGL2RenderingContext,
    variant: LinesVariant,
  ) {
    this.prog = program(gl, VS_QUAD, variant === "glow" ? FS_GLOW : FS_GROUND, ["p"]);
    this.vao = fullScreenTriangle(gl, this.prog.a.p);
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
    gl.uniform1f(u.uMaxW ?? null, params.maxWidth ?? 0.44);
    gl.uniform1i(u.uWeight ?? null, params.weight ? 1 : 0);
    gl.uniform3fv(u.uInk ?? null, params.ink);
    if (params.bg) gl.uniform3fv(u.uBg ?? null, params.bg);
    gl.uniform3fv(u.uRamp ?? null, params.ramp);
    const caps = params.caps;
    gl.uniform1i(u.uCaps ?? null, caps ? caps.count : 0);
    if (caps && caps.count) {
      gl.uniform4fv(u.uCapBox ?? null, caps.boxes);
      gl.uniform1fv(u.uCap ?? null, caps.caps);
      gl.uniform1f(u.uCapSoft ?? null, caps.soft);
    }
    gl.uniform1i(u.uHasFlag ?? null, mask.flagTex ? 1 : 0);
    if (mask.flagTex) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, mask.flagTex);
      gl.uniform1i(u.uFlag ?? null, 1);
      gl.activeTexture(gl.TEXTURE0);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
