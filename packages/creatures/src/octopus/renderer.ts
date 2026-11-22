/*
  The octopus's renderer: engraved solids, tubes and membranes on the deep seabed, with a
  shadow map (PCF), fog, the lantern, the opaque jar and the squeeze through its mouth in the
  vertex shader. Ported from experiments/creatures/worlds/octopus/index.html (class Renderer).
  The striation pass is the engine's LinesPass, variant "ground". Changes for the card:
  - the mask has a flag attachment (06 section 1): 1 where the octopus (and a shell it carries)
    is drawn, so the text limiter leaves it alone;
  - the seabed reaches further to the sides (overscan, 06 section 1), coarser where it is far;
  - the prototype's unused meshes (cube, hex nut) and its glass pass (no item is glass) are left out.
*/
import { MaskTarget, program, type Program } from "../engine/gl";
import { LinesPass, type LinesParams } from "../engine/lines";
import { lerp, v3, type Mat4, type Vec3 } from "../engine/math";
import { NP, armR, type Octopus } from "./octopus";
import { JAR, ground, jarR } from "./world";

const VS_SOLID = `#version 300 es
in vec3 aPos; in vec3 aNor; in vec2 aUV; uniform mat4 uVP, uModel; uniform vec3 uScale, uJO, uJA; uniform float uShape, uJOn, uSqz; out vec3 vWP, vN, vL; out vec2 vUV;
// the jar's inner radius along its axis (as in world.ts)
float jR(float s){ if(s<0.06) return ${JAR.R}-0.06+sqrt(max(0.,0.0036-(0.06-s)*(0.06-s))); if(s<0.6) return ${JAR.R}; if(s<0.7) return mix(${JAR.R},${JAR.Rn},smoothstep(0.,1.,(s-0.6)/0.1)); return ${JAR.Rn}; }
void main(){ vec3 p=aPos, n=aNor;
  if(uShape>0.5&&uShape<1.5){ float s=p.y, kx=1.+0.2*s, kz=1.+0.1*s-0.07*s*s; p.x*=kx; p.z*=kz; p.y*=1.+0.04*s; n=normalize(vec3(n.x/kx,n.y,n.z/kz)); }   // a pear-shaped mantle
  if(uShape>1.5){ p.z*=1.-0.45*p.y*p.y; p.x*=1.+0.12*p.y; }   // a crab's carapace: broad in front, domed
  vec4 w=uModel*vec4(p*uScale,1.); vec3 nw=normalize(mat3(uModel)*(n/uScale));
  // soft body in a hard jar: whatever is inside is pressed against the wall, and squeezes to pass the mouth
  if(uJOn>0.001&&uSqz>0.5){ vec3 d=w.xyz-uJO; float s=dot(d,uJA); vec3 rv=d-uJA*s; float r=length(rv), L=${JAR.L.toFixed(2)};
    float lim=s<L ? jR(max(s,0.))-0.022 : (uSqz>1.5 ? ${JAR.Rn}-0.02+(s-L)*1.4 : 1e3);
    if(s<0.03){ w.xyz+=uJA*(0.03-s)*uJOn; }
    if(r>lim&&r>1e-4){ w.xyz-=rv*(1.-lim/r)*uJOn; nw=normalize(mix(nw,rv/r,0.75*uJOn)); } }
  vWP=w.xyz; vN=nw; vL=aPos; vUV=aUV; gl_Position=uVP*w; }`;
const FS_DEPTH = `#version 300 es
precision highp float; out vec4 o; void main(){ o=vec4(1.); }`;
const FS_SOLID = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vWP, vN, vL; in vec2 vUV; layout(location=0) out vec4 o; layout(location=1) out vec4 oFlag;
uniform vec3 uCam, uLight, uKey, uGaze; uniform float uTone, uSat, uRamp, uPattern, uTime, uNoise, uBlink, uPupil, uFlag; uniform vec4 uSkin, uLamp, uCamo; uniform vec2 uFog, uHeight; uniform vec4 uWater, uClear;
uniform mat4 uLVP; uniform sampler2DShadow uShadow;
float h3(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec3 bump(vec3 N, float h, float k){ vec3 dx=dFdx(vWP), dy=dFdy(vWP); float hx=dFdx(h), hy=dFdy(h);
  vec3 r1=cross(dy,N), r2=cross(N,dx); float det=dot(dx,r1); vec3 g=sign(det)*(hx*r1+hy*r2); return normalize(abs(det)*N-k*g); }
// soft shadow from the faint light above (5x5 PCF); wider on the sand, so contact shadows pool under the animal
float shade(float soft){ vec4 lp=uLVP*vec4(vWP,1.); vec3 q=lp.xyz/lp.w*0.5+0.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) return 1.;
  float s=0., ts=soft/1024.; if(soft>3.){ for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s+=texture(uShadow,vec3(q.xy+vec2(i,j)*ts*1.6,q.z-0.003)); return s/9.; }
  for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++) s+=texture(uShadow,vec3(q.xy+vec2(i,j)*ts,q.z-0.003)); return s/25.; }
// card: the deep water's own faint engraving (06 section 1), dimmer with height but never gone: what far things fog into
vec4 water(){ return vec4(mix(uWater.x,uWater.y,smoothstep(0.5,3.,vWP.z)),0.32,0.15,uWater.z); }
void main(){ if(uPattern>12.5){ o=water(); oFlag=vec4(0.); return; }   // the water column behind everything
  vec3 N=normalize(vN), V=normalize(uCam-vWP); bool backF=dot(N,V)<0.; if(backF) N=-N;
  bool isSkin=uPattern>2.5&&uPattern<5.5, isArm=uPattern>4.5&&uPattern<5.5, isEye=uPattern>3.5&&uPattern<4.5; vec3 q=vL*uNoise;
  float m=vn(q*3.)*0.6+vn(q*7.)*0.4, sp=vn(q*40.), chrom=smoothstep(0.7,0.9,sp)*0.7, pap=smoothstep(0.68,0.95,vn(q*16.));
  float sk=0., ring=0., inner=0.;
  if(isArm){ float th=vUV.y*6.2831853, ven=cos(th);   // suckers: two staggered rows on the flat underside
    if(ven>0.15){ float side=sin(th), qq=vUV.x*34.+(side>0.?0.5:0.); vec2 c=vec2(fract(qq)-0.5,(abs(side)-0.4)*2.3);
      float r=length(c)/max(0.46-0.3*vUV.x,0.13); sk=1.-smoothstep(0.92,1.,r); ring=smoothstep(0.5,0.62,r)*sk; inner=1.-smoothstep(0.38,0.5,r); } }
  if(isSkin&&!isEye) N=bump(N, pap*(isArm?0.9:0.5)+m*0.25+ring*1.1-inner*0.6*sk+(isArm?0.035*sin(vUV.x*150.):0.), isArm?0.011:0.007);
  if(uPattern>7.5&&uPattern<8.5) N=bump(N, vn(vWP*14.)*0.6+vn(vWP*42.)*0.25+smoothstep(0.04,0.,abs(vn(vWP*4.5)-0.5))*0.5, 0.02);   // rock
  float ndv=max(dot(N,V),0.), sh=shade(uPattern>6.5&&uPattern<7.5?3.6:1.5);
  vec3 Lk=normalize(uKey), Lf=normalize(uLight), Lr=normalize(vec3(-0.25,0.95,0.4));
  float wrap=isSkin?0.45:0.1, dk=max((dot(N,Lk)+wrap)/(1.+wrap),0.)*mix(0.22,1.,sh), df=max(dot(N,Lf),0.);
  // the lantern: a point of light in the water, falling off fast
  vec3 Ld=uLamp.xyz-vWP; float ld=length(Ld); vec3 Ll=Ld/max(ld,1e-4); float att=uLamp.w/(1.+ld*ld*7.), dl=max((dot(N,Ll)+wrap)/(1.+wrap),0.)*att;
  float rim=pow(1.-ndv,3.)*clamp(dot(N,Lr)+0.45,0.,1.)*0.8, lam=0.1+dk*0.62+df*0.12+dl*1.15;
  float specK=pow(max(dot(N,normalize(Lk+V)),0.),isSkin?56.:30.)*sh, specF=pow(max(dot(N,normalize(Lf+V)),0.),isSkin?44.:24.), sheen=pow(max(dot(N,normalize(Lk+V)),0.),10.)*sh;
  float specL=pow(max(dot(N,normalize(Ll+V)),0.),isSkin?48.:26.)*att;
  float spec=specK*0.8+specF*0.12+sheen*0.08+specL*1.1, cst=0.;
  float tone=uTone*lam+spec*0.25*uTone+rim*0.3*uTone, ramp=uRamp+(1.-ndv)*0.12, sat=uSat;
  if(isSkin){ // a pale animal whose blue lives in its patterns; wet highlights, a cool rim, light wrapping into the flesh
    float cloud=smoothstep(0.24,0.,abs(fract(q.z*1.3+q.x*0.5-uTime*0.5)-0.5))*uSkin.w;
    float net=(1.-smoothstep(0.,0.1,abs(vn(q*3.4)-0.5)))*(0.55+0.45*vn(q*1.3)), blot=smoothstep(0.42,0.7,vn(q*2.2+3.));
    float b=0.58-(m-0.5)*(0.3+0.4*uSkin.x)-net*(0.1+0.16*uSkin.x)-chrom*(0.06+0.12*uSkin.x)+pap*0.12-cloud*0.38;
    b=mix(b,b*0.42,uSkin.y); b=mix(b,0.95,uSkin.z);
    tone=b*lam*(uTone/0.62)+spec*0.5*(uTone/0.62)+rim*0.5+cst*0.16; ramp=0.38+0.32*m+0.12*blot+(1.-ndv)*0.2+spec*0.15+rim*0.25-uSkin.y*0.2+uSkin.z*0.25;
    // card: the animal is the clearest thing in the band (founder review): a cool fill and a stronger rim lift its skin off the dark rocks
    if(uClear.w>0.5) tone+=uClear.x*(0.07+0.5*rim+0.1*max(N.z,0.))*(1.-uCamo.x);
    sat=clamp(0.26+blot*(0.3+0.5*uSkin.x)+net*0.3+chrom*0.5*uSkin.x+cloud*0.6+uSkin.y*0.45+rim*0.3,0.,1.)*(1.-uSkin.z*0.8);
    if(sk>0.){ tone=mix(tone,mix(0.74,0.24,inner)*lam+spec*0.5,sk); ramp=mix(ramp,0.8,sk); sat=mix(sat,0.12,sk); }
    // camouflage: the colour and texture of its cover, a shade lighter and a little bluer so it can still be found
    if(uCamo.x>0.001&&!isEye){ float k=uCamo.x*(1.-0.4*sk), ct, cr, cs;
      if(uCamo.y<1.5){ float en=vn(q*7.), ck=smoothstep(0.06,0.,abs(vn(q*3.4)-0.5)); ct=0.44*lam*(0.65+0.5*en)*(1.-0.5*ck)*1.45+spec*0.4+rim*0.45; cr=0.6+0.2*en; cs=0.32; }
      else { float rg=0.5+0.5*sin(q.y*60.); ct=0.5*lam*(0.86+0.14*rg)*1.4+spec*0.6+rim*0.4; cr=0.58+0.1*rg; cs=0.26; }   // the jar's glaze
      tone=mix(tone,ct,k); ramp=mix(ramp,cr,k); sat=mix(sat,cs,k); } }
  if(isEye){ // a wet eye: lidded iris, a level pupil that narrows or widens, an occasional blink
    vec3 p=normalize(vL), g=normalize(uGaze); float c=dot(p,g);
    if(p.z<1.-2.*uBlink&&c>0.42){ vec3 hz=cross(g,vec3(0,0,1)); hz=length(hz)<1e-3?vec3(1,0,0):normalize(hz); vec3 vt=cross(hz,g), qv=p-g*c;
      float iris=smoothstep(0.42,0.5,c); tone=mix(tone,(0.62+0.25*m)*lam,iris); ramp=mix(ramp,0.9,iris); sat=mix(sat,0.5,iris);
      float x=dot(qv,hz)/mix(0.46,0.3,uPupil), z=dot(qv,vt)/mix(0.11,0.3,uPupil), pu=1.-smoothstep(0.85,1.,x*x+z*z);
      tone=mix(tone,0.03,pu); ramp=mix(ramp,0.05,pu); tone+=specK*1.6*iris+specF*0.6*iris; }
    float lidEdge=1.-smoothstep(0.0,0.06,abs(p.z-(1.-2.*uBlink))); tone*=1.-0.6*lidEdge*step(0.02,uBlink); }
  if(uPattern>6.5&&uPattern<7.5){ float gr=vn(vWP*70.)*0.5+vn(vWP*24.)*0.5, rip=0.5+0.5*sin(vWP.x*16.+vWP.y*5.+vn(vWP*3.)*6.);   // sand, ripples
    tone=uTone*(0.8+0.25*gr)*(0.8+0.2*rip)*(0.3+0.7*sh)*(0.35+dk*0.65)+dl*0.85*(0.8+0.2*rip)+specL*0.15; ramp=0.55+dl*0.3; sat=dl*0.35; }
  if(uPattern>7.5&&uPattern<8.5){ float cr=smoothstep(0.05,0.,abs(vn(vWP*4.5)-0.5)), en=vn(vWP*9.);   // rock: encrusted, cracked
    tone=uTone*lam*(0.65+0.5*en)*(1.-0.55*cr)+spec*0.25; ramp=0.45+0.2*en+dl*0.3; sat=0.08+dl*0.3; }
  if(uPattern>8.5&&uPattern<9.5){ vec2 h=vL.xy+vec2(0.,0.95); float rib=0.5+0.5*cos(atan(h.x,h.y)*26.), gro=0.5+0.5*sin(length(h)*38.);   // a scallop: ribs fanning from the hinge
    tone=uTone*lam*(0.62+0.3*rib)*(0.9+0.1*gro)+spec*0.7; ramp=0.72+0.15*rib; sat=0.3; }
  if(uPattern>9.5&&uPattern<10.5){ float a=atan(vL.y,vL.x), fil=0.5+0.5*cos(a*18.+vL.z*4.);   // a tube worm's crown of feathery filaments
    tone=uTone*(0.35+0.65*fil)*lam+spec*0.5; ramp=0.75+0.2*fil; sat=0.75; }
  if(uPattern>10.5&&uPattern<11.5){ tone=uTone*lam*(0.72+0.3*vn(vL*9.))+spec*0.55+rim*0.2; ramp=0.5+0.15*vn(vL*5.); sat=0.18; }   // crab
  if(uPattern>11.5){ float rings=0.5+0.5*sin(vL.x*140.+vn(vL*6.)*2.), crust=smoothstep(0.55,0.8,vn(vL*14.))*smoothstep(0.05,-0.12,vL.z), band=smoothstep(0.012,0.,abs(vL.x-0.66))+smoothstep(0.012,0.,abs(vL.x-0.12));   // an old glazed jar: throwing rings, a worn band, crust where it meets the sand
    float gl=pow(max(dot(N,normalize(Lk+V)),0.),70.)*sh*1.2+specL*1.6;
    tone=uTone*lam*(0.86+0.14*rings)*(1.-0.35*crust)*(1.-0.3*band)+gl*0.9+rim*0.3; ramp=0.42+0.12*rings+band*0.25; sat=0.1+band*0.25+dl*0.2;
    if(backF) { tone=0.035+0.05*dl; ramp=0.1; sat=0.; }   // inside the mouth: dark
    // card: a little of the light from above catches the glaze, so the body reads round and the rim and lip read (founder review)
    else if(uClear.w>0.5){ float gz=pow(max(dot(N,normalize(vec3(0.,0.,1.)+V)),0.),22.); tone+=uClear.z*(0.14*max(N.z,0.)+0.6*gz)*(1.-0.35*crust); ramp+=uClear.z*0.4*gz; } }
  // card: the water's light falls off with height above the seabed, so the world behind the text is dark (06 section 1)
  if(uPattern>6.5&&uPattern<8.5) tone*=1.-0.85*smoothstep(uHeight.x,uHeight.y,vWP.z);
  // the deep: far things fade into the dark water
  float fd=length(uCam-vWP), fg=smoothstep(uFog.x,uFog.y,fd);
  // card: a thing fogs into the water; it stays opaque until well into the fog, so the water's 2D light never shows through a bright thing (the text limiter only sees this layer)
  vec4 W=water(); W.a=mix(1.,W.a,smoothstep(0.8,1.,fg));
  o=uWater.w>0.5 ? mix(vec4(clamp(tone,0.,1.),clamp(ramp,0.,1.),sat,1.),W,fg) : vec4(clamp(tone,0.,1.)*(1.-fg*0.85),clamp(ramp,0.,1.),sat,1.-fg); oFlag=vec4(uFlag); }`;

const I4 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const ONE: Vec3 = [1, 1, 1];

/** The water column sheet: beyond the fog (fully fogged at every camera), wider and taller than any view. */
export const WATER = { y: 9, x: 40, z0: -3, z1: 30 };
/** The seabed sheet: x across (dense where the animal lives, coarser out to the overscan), y in depth. */
export const SEABED = { X0: -5, X1: 5, XO: 8.5, NX: 150, NXO: 20, NY: 84, Y0: -3.2, Y1: 5.5 };

type MeshName = "sphere" | "water" | "seabed" | "jar" | "shell" | "tube" | "web" | "rock0" | "rock1";
type Mesh = { v: WebGLVertexArrayObject; count: number; bufs: Partial<Record<"aPos" | "aNor" | "aUV", WebGLBuffer>>; p: Float32Array; n: Float32Array; uv: Float32Array | null };
export type Item = { mesh: MeshName; model?: Mat4; scale?: readonly number[]; tone: number; pattern?: number; cast?: boolean; noise?: number; shape?: number; sqz?: number; sat?: number; ramp?: number; flag?: number };
export type DrawArgs = {
  VP: Mat4; cam: Vec3; items: Item[]; fw: number; fh: number; light: Vec3; key: Vec3; LVP: Mat4; skin: number[]; gaze: Vec3;
  time: number; blink: number; pupil: number; lamp: number[]; fog: number[]; height: number[]; water: number[]; clear: number[]; camo: number[]; jarOn: number;
  lines: Omit<LinesParams, "ink" | "ramp"> & { bg: readonly number[] };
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
  private meshes: Record<MeshName, Mesh>;
  readonly WK = 13;
  /** The tube's UVs never change: sent once. */
  uvSent = false;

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
    this.mask = new MaskTarget(gl, true);
    // shadow map: the faint light from above
    this.sdepth = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.sdepth); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.SM, this.SM);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.sfbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sfbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.sdepth, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    const sp: number[] = [], si: number[] = [], SL = 22, ST = 16;
    for (let a = 0; a <= ST; a++) { const th = (a / ST) * Math.PI; for (let b = 0; b <= SL; b++) { const ph = (b / SL) * 2 * Math.PI; sp.push(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)); } }
    for (let a = 0; a < ST; a++) for (let b = 0; b < SL; b++) { const i0 = a * (SL + 1) + b; si.push(i0, i0 + SL + 1, i0 + 1, i0 + 1, i0 + SL + 1, i0 + SL + 2); }
    const sphere = this.mesh(sp, sp, null, si);
    // rocks: spheres pushed about by noise, two shapes
    const nz = (x: number, y: number, z: number, s: number) => { let v = 0, a = 1, f = 1; for (let o = 0; o < 4; o++) { v += a * Math.sin(x * f * 2.1 + s + Math.sin(y * f * 1.7 + s * 2)) * Math.cos(z * f * 2.3 - s + Math.sin(x * f * 1.3)); a *= 0.5; f *= 2.03; } return v; };
    const rocks = [0, 1].map((k) => {
      const rp: number[] = [], ri: number[] = [], SLr = 36, STr = 24, sd = k * 3.7 + 1.1;
      for (let a = 0; a <= STr; a++) {
        const th = (a / STr) * Math.PI;
        for (let b = 0; b <= SLr; b++) {
          const ph = (b / SLr) * 2 * Math.PI, d = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)] as const;
          const r = 1 + 0.2 * nz(d[0] * 1.2, d[1] * 1.2, d[2] * 1.2, sd) + 0.06 * nz(d[0] * 4, d[1] * 4, d[2] * 4, sd + 2);
          rp.push(d[0] * r, d[1] * r, d[2] < 0 ? d[2] * r * 0.6 : d[2] * r);
        }
      }
      for (let a = 0; a < STr; a++) for (let b = 0; b < SLr; b++) { const i0 = a * (SLr + 1) + b; ri.push(i0, i0 + SLr + 1, i0 + 1, i0 + 1, i0 + SLr + 1, i0 + SLr + 2); }
      const nn = new Float32Array(rp.length);
      for (let i = 0; i < ri.length; i += 3) {
        const ids = [ri[i]!, ri[i + 1]!, ri[i + 2]!], [A, Bq, C] = ids.map((j) => [rp[j * 3]!, rp[j * 3 + 1]!, rp[j * 3 + 2]!]) as [number[], number[], number[]], n = v3.cross(v3.sub(Bq, A), v3.sub(C, A));
        for (const j of ids) { nn[j * 3]! -= n[0]; nn[j * 3 + 1]! -= n[1]; nn[j * 3 + 2]! -= n[2]; }
      }
      for (let i = 0; i < nn.length; i += 3) { const l = Math.hypot(nn[i]!, nn[i + 1]!, nn[i + 2]!) || 1; nn[i]! /= l; nn[i + 1]! /= l; nn[i + 2]! /= l; }
      return this.mesh(rp, nn, null, ri);
    });
    // the seabed: a wide sheet following the sand's height. The prototype's 150 x 84 over x ±5, y −3.2…5.5,
    // with 20 coarser columns each side out to ±8.5 (overscan for wide cards; out there it is in the fog)
    let seabed: Mesh;
    {
      const { X0, X1, XO, NX, NXO, NY, Y0, Y1 } = SEABED, xs: number[] = [];
      for (let i = 0; i < NXO; i++) xs.push(lerp(-XO, X0, i / NXO));
      for (let i = 0; i <= NX; i++) xs.push(lerp(X0, X1, i / NX));
      for (let i = 1; i <= NXO; i++) xs.push(lerp(X1, XO, i / NXO));
      const cols = xs.length, gp: number[] = [], gn: number[] = [], gi: number[] = [];
      for (let j = 0; j <= NY; j++)
        for (const x of xs) {
          const y = Y0 + (Y1 - Y0) * Math.pow(j / NY, 1.35), z = ground(x, y), e = 0.01, nx = -(ground(x + e, y) - ground(x - e, y)) / (2 * e), ny = -(ground(x, y + e) - ground(x, y - e)) / (2 * e), l = Math.hypot(nx, ny, 1);
          gp.push(x, y, z); gn.push(nx / l, ny / l, 1 / l);
        }
      for (let j = 0; j < NY; j++) for (let i = 0; i < cols - 1; i++) { const i0 = j * cols + i; gi.push(i0, i0 + 1, i0 + cols, i0 + 1, i0 + cols + 1, i0 + cols); }
      seabed = this.mesh(gp, gn, null, gi);
    }
    // the jar: a lathe around its axis (local x), a rolled lip at the mouth
    let jar: Mesh;
    {
      const prof: [number, number][] = [];
      for (let i = 0; i <= 10; i++) { const a = ((i / 10) * Math.PI) / 2; prof.push([0.06 - Math.cos(a) * 0.06, JAR.R - 0.06 + Math.sin(a) * 0.06]); }
      prof.unshift([0, 0]);
      for (let i = 1; i <= 12; i++) prof.push([0.06 + ((0.6 - 0.06) * i) / 12, JAR.R]);
      for (let i = 1; i <= 10; i++) { const s = 0.6 + (0.1 * i) / 10; prof.push([s, jarR(s)]); }
      for (let i = 1; i <= 4; i++) prof.push([0.7 + ((JAR.L - 0.025 - 0.7) * i) / 4, JAR.Rn]);
      for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI * 1.25; prof.push([JAR.L - 0.022 + Math.cos(a) * 0.022, JAR.Rn + JAR.lip * 0.5 + Math.sin(a) * JAR.lip * 0.75]); }
      prof.push([JAR.L - 0.03, JAR.Rn - 0.012]); prof.push([0.7, JAR.Rn - 0.012]);
      const jp: number[] = [], jn: number[] = [], ji: number[] = [], SEG = 48;
      prof.forEach(([s, r], k) => {
        const pa = prof[Math.max(0, k - 1)]!, pb = prof[Math.min(prof.length - 1, k + 1)]!, ts = pb[0] - pa[0], tr = pb[1] - pa[1], tl = Math.hypot(ts, tr) || 1, ns = -tr / tl, nr = ts / tl;
        for (let j = 0; j <= SEG; j++) { const a = (j / SEG) * 2 * Math.PI; jp.push(s, Math.cos(a) * r, Math.sin(a) * r); jn.push(ns, Math.cos(a) * nr, Math.sin(a) * nr); }
      });
      for (let k = 0; k < prof.length - 1; k++) for (let j = 0; j < SEG; j++) { const i0 = k * (SEG + 1) + j; ji.push(i0, i0 + SEG + 1, i0 + 1, i0 + 1, i0 + SEG + 1, i0 + SEG + 2); }
      jar = this.mesh(jp, jn, null, ji);
    }
    // a scallop: a shallow cap, hinge toward -y
    let shell: Mesh;
    {
      const shp: number[] = [], shn: number[] = [], shi: number[] = [], A = 20, Bn = 12;
      for (let a = 0; a <= Bn; a++)
        for (let b = 0; b <= A; b++) {
          const r = a / Bn, th = (b / A) * 2 * Math.PI, x = Math.cos(th) * r, y = Math.sin(th) * r * 0.92, z = (1 - r * r) * 0.55;
          shp.push(x, y, z); shn.push(...v3.norm([2 * x * 0.55, (2 * y * 0.55) / 0.85, 1]));
        }
      for (let a = 0; a < Bn; a++) for (let b = 0; b < A; b++) { const i0 = a * (A + 1) + b; shi.push(i0, i0 + A + 1, i0 + 1, i0 + 1, i0 + A + 1, i0 + A + 2); }
      shell = this.mesh(shp, shn, null, shi);
    }
    // dynamic: arm tubes (8 arms x NP rings x 13 verts) and the web between arm roots
    const M = 12, ring = M + 1, ti: number[] = [];
    for (let a = 0; a < 8; a++) { const o = a * NP * ring; for (let k = 0; k < NP - 1; k++) for (let j = 0; j < M; j++) { const i0 = o + k * ring + j; ti.push(i0, i0 + ring, i0 + 1, i0 + 1, i0 + ring, i0 + ring + 1); } }
    const tube = this.mesh(new Float32Array(8 * NP * ring * 3), new Float32Array(8 * NP * ring * 3), new Float32Array(8 * NP * ring * 2), ti, true);
    const WK = this.WK, wi: number[] = [];
    for (let a = 0; a < 8; a++) { const o = a * WK * 2; for (let k = 0; k < WK - 1; k++) { const i0 = o + k * 2; wi.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2); } }
    const web = this.mesh(new Float32Array(8 * WK * 2 * 3), new Float32Array(8 * WK * 2 * 3), new Float32Array(8 * WK * 2 * 2), wi, true);
    // the water column: a far vertical sheet behind the whole scene (card only), at y = WATER.y
    const { y: wy, x: wx, z0, z1 } = WATER, water = this.mesh([-wx, wy, z0, wx, wy, z0, wx, wy, z1, -wx, wy, z1], [0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0], null, [0, 1, 2, 0, 2, 3]);
    this.meshes = { sphere, water, seabed, jar, shell, tube, web, rock0: rocks[0]!, rock1: rocks[1]! };
  }
  get tube() { return this.meshes.tube; }
  get web() { return this.meshes.web; }
  private mesh(p: number[] | Float32Array, n: number[] | Float32Array, uv: Float32Array | null, idx: number[], dynamic = false): Mesh {
    const gl = this.gl, v = gl.createVertexArray();
    this.vaos.push(v);
    gl.bindVertexArray(v);
    const bufs: Mesh["bufs"] = {};
    const P = p instanceof Float32Array ? p : new Float32Array(p), N = n instanceof Float32Array ? n : new Float32Array(n);
    for (const [name, data, size] of [["aPos", P, 3], ["aNor", N, 3], ["aUV", uv, 2]] as const) {
      const l = this.pS.a[name] ?? -1;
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
  upload(m: Mesh, uv = false) {
    const gl = this.gl;
    for (const [name, data] of [["aPos", m.p], ["aNor", m.n], ["aUV", uv ? m.uv : null]] as const) {
      const b = m.bufs[name];
      if (!b || !data) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    }
  }
  draw({ VP, cam, items, fw, fh, light, key, LVP, skin, gaze, time, blink, pupil, lamp, fog, height, water, clear, camo, jarOn, lines }: DrawArgs) {
    const gl = this.gl;
    this.mask.ensure(fw, fh);
    for (const pr of [this.pS, this.pD]) { gl.useProgram(pr.p); gl.uniform3f(pr.u.uJO ?? null, JAR.o[0], JAR.o[1], JAR.zc); gl.uniform3f(pr.u.uJA ?? null, JAR.ax[0], JAR.ax[1], 0); gl.uniform1f(pr.u.uJOn ?? null, jarOn); }
    // shadow pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sfbo); gl.viewport(0, 0, this.SM, this.SM); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    const D = this.pD, du = D.u;
    gl.useProgram(D.p); gl.uniformMatrix4fv(du.uVP ?? null, false, LVP);
    for (const it of items) {
      if (it.cast === false) continue;
      const m = this.meshes[it.mesh]; gl.bindVertexArray(m.v);
      gl.uniformMatrix4fv(du.uModel ?? null, false, it.model || I4); gl.uniform3fv(du.uScale ?? null, it.scale || ONE); gl.uniform1f(du.uShape ?? null, it.shape || 0); gl.uniform1f(du.uSqz ?? null, it.sqz || 0);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    this.mask.begin();
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    const S = this.pS, u = S.u;
    gl.useProgram(S.p);
    gl.uniformMatrix4fv(u.uVP ?? null, false, VP); gl.uniform3fv(u.uCam ?? null, cam); gl.uniform3fv(u.uLight ?? null, light); gl.uniform3fv(u.uKey ?? null, key); gl.uniformMatrix4fv(u.uLVP ?? null, false, LVP);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.sdepth); gl.uniform1i(u.uShadow ?? null, 1); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(u.uBlink ?? null, blink); gl.uniform1f(u.uPupil ?? null, pupil);
    gl.uniform4fv(u.uSkin ?? null, skin); gl.uniform3fv(u.uGaze ?? null, gaze); gl.uniform1f(u.uTime ?? null, time); gl.uniform4fv(u.uLamp ?? null, lamp); gl.uniform2fv(u.uFog ?? null, fog); gl.uniform2fv(u.uHeight ?? null, height); gl.uniform4fv(u.uWater ?? null, water); gl.uniform4fv(u.uClear ?? null, clear); gl.uniform4fv(u.uCamo ?? null, camo);
    for (const it of items) {
      const m = this.meshes[it.mesh]; gl.bindVertexArray(m.v);
      gl.uniformMatrix4fv(u.uModel ?? null, false, it.model || I4); gl.uniform3fv(u.uScale ?? null, it.scale || ONE);
      gl.uniform1f(u.uShape ?? null, it.shape || 0); gl.uniform1f(u.uSqz ?? null, it.sqz || 0); gl.uniform1f(u.uTone ?? null, it.tone); gl.uniform1f(u.uSat ?? null, it.sat || 0); gl.uniform1f(u.uRamp ?? null, it.ramp || 0);
      gl.uniform1f(u.uPattern ?? null, it.pattern || 0); gl.uniform1f(u.uNoise ?? null, it.noise || 1); gl.uniform1f(u.uFlag ?? null, it.flag || 0);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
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
    gl.deleteProgram(this.pS.p); gl.deleteProgram(this.pD.p); this.lines.dispose();
    this.buffers = []; this.vaos = [];
  }
}

/** Per ring angle: the flattened offset (cos·fl, sin) and the unit normal's weights (cos/fl, sin)/|…| (the prototype's, precomputed). */
const RING = Array.from({ length: 13 }, (_, j) => {
  const th = (j / 12) * 2 * Math.PI, c = Math.cos(th), s = Math.sin(th), fl = c > 0 ? 0.74 : 1, l = Math.hypot(c / fl, s) || 1;
  return [c * fl, s, c / fl / l, s / l] as const;
});

// fill the arm-tube and web buffers from the arms' curves
export function buildArms(oc: Octopus, r: Renderer) {
  const M = 12, ring = M + 1, tube = r.tube, P = tube.p, Nn = tube.n, U = tube.uv!;
  oc.arms.forEach((arm, a) => {
    const pts = arm.pts, o = a * NP * ring;
    let N1: Vec3 | null = null;
    for (let k = 0; k < NP; k++) {
      const u = k / (NP - 1), p = pts[k]!, T = v3.norm(v3.sub(pts[Math.min(NP - 1, k + 1)]!, pts[Math.max(0, k - 1)]!));
      // the sucker side is carried along the arm without twisting (parallel transport), starting toward the mouth
      if (!N1) { const out = v3.norm([T[0], T[1], 0]); N1 = v3.add(v3.scale(out, -0.6), [0, 0, -1]); }
      N1 = v3.sub(N1, v3.scale(T, v3.dot(N1, T)));
      N1 = v3.len(N1) < 1e-5 ? v3.norm(v3.cross(T, [0, 1, 0])) : v3.norm(N1);
      const N2 = v3.cross(T, N1), rr = armR(u);
      // the ring: N1 and N2 are orthonormal, so each vertex's normal length is known per angle (RING)
      for (let j = 0; j <= M; j++) {
        const g = RING[j]!, cf = g[0], s = g[1], cn = g[2], q = o + k * ring + j;
        P[q * 3] = p[0] + (N1[0] * cf + N2[0] * s) * rr; P[q * 3 + 1] = p[1] + (N1[1] * cf + N2[1] * s) * rr; P[q * 3 + 2] = p[2] + (N1[2] * cf + N2[2] * s) * rr;
        Nn[q * 3] = N1[0] * cn + N2[0] * g[3]!; Nn[q * 3 + 1] = N1[1] * cn + N2[1] * g[3]!; Nn[q * 3 + 2] = N1[2] * cn + N2[2] * g[3]!; U[q * 2] = u; U[q * 2 + 1] = j / M;
      }
    }
  });
  // the interbrachial web: a membrane between neighbouring arm roots
  const WK = r.WK, WP = r.web.p, WN = r.web.n;
  const at = (Pp: Vec3[], s: number) => { const i = Math.min(Math.floor(s), NP - 2), f = s - i; return v3.lerp(Pp[i]!, Pp[i + 1]!, f); };
  for (let a = 0; a < 8; a++) {
    const A0 = oc.arms[a]!.pts, B0 = oc.arms[(a + 1) % 8]!.pts, A: Vec3[] = [], B: Vec3[] = [];
    for (let k = 0; k < WK; k++) { A.push(at(A0, k * 0.62)); B.push(at(B0, k * 0.62)); }
    for (let k = 0; k < WK; k++) {
      const depth = 1 - Math.pow(k / (WK - 1), 1.2) * 0.85, pa = v3.lerp(A[k]!, B[k]!, (1 - depth) * 0.5), pb = v3.lerp(B[k]!, A[k]!, (1 - depth) * 0.5);
      const nA = v3.cross(v3.sub(A[Math.min(k + 1, WK - 1)]!, A[Math.max(k - 1, 0)]!), v3.sub(pb, pa)), n = v3.norm(nA[2] < 0 ? v3.scale(nA, -1) : nA);
      for (const [i, p] of [[0, pa], [1, pb]] as const) { const q = (a * WK + k) * 2 + i; WP[q * 3] = p[0]; WP[q * 3 + 1] = p[1]; WP[q * 3 + 2] = p[2] - 0.006; WN[q * 3] = n[0]; WN[q * 3 + 1] = n[1]; WN[q * 3 + 2] = n[2]; }
    }
  }
  r.upload(r.tube, !r.uvSent); r.upload(r.web); r.uvSent = true;
}
