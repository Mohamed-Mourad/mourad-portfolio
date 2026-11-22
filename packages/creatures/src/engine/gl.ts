/*
  WebGL2 helpers that are identical in all three prototypes: compiling a program with its uniform
  table, the full-screen triangle, and the mask target (an RGBA8 colour buffer with a full mip
  chain for the bloom, plus a 16-bit depth buffer).
*/

export type Program = {
  p: WebGLProgram;
  u: Record<string, WebGLUniformLocation | null>;
};

/** Compiles and links a program. `attribs` binds attribute names to locations before linking. */
export function program(gl: WebGL2RenderingContext, vs: string, fs: string, attribs?: readonly string[]): Program {
  const make = (type: number, src: string) => {
    const s = gl.createShader(type);
    if (!s) throw new Error("createShader failed");
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };
  const p = gl.createProgram();
  if (!p) throw new Error("createProgram failed");
  gl.attachShader(p, make(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, fs));
  attribs?.forEach((name, i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
  const u: Record<string, WebGLUniformLocation | null> = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(p, i);
    if (info) u[info.name.replace("[0]", "")] = gl.getUniformLocation(p, info.name);
  }
  return { p, u };
}

/** A vertex array holding one full-screen triangle, bound to attribute `p` of `prog`. */
export function fullScreenTriangle(gl: WebGL2RenderingContext, prog: WebGLProgram, attribute = "p"): WebGLVertexArrayObject {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const l = gl.getAttribLocation(prog, attribute);
  gl.enableVertexAttribArray(l);
  gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  return vao;
}

/**
 * The off-screen mask the creature is drawn into before it is engraved. Re-created on resize.
 * With `flag` it has a second colour attachment (R8, location 1): 1 where the creature (not the
 * world) is drawn, so the lines pass can keep the text limiter off the creature (06, section 1).
 * Every program drawing into a flagged mask writes `layout(location=1) out vec4`.
 */
export class MaskTarget {
  fbo: WebGLFramebuffer | null = null;
  tex: WebGLTexture | null = null;
  flagTex: WebGLTexture | null = null;
  depth: WebGLRenderbuffer | null = null;
  w = 0;
  h = 0;
  constructor(
    private gl: WebGL2RenderingContext,
    readonly withFlag = false,
  ) {}
  /** Binds the mask, sets the viewport and clears colour (and flag) to 0 and depth to 1. */
  begin() {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, this.w, this.h);
    gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
    if (this.withFlag) gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 0]);
    gl.clearBufferfv(gl.DEPTH, 0, [1]);
  }
  ensure(w: number, h: number) {
    const gl = this.gl;
    if (this.fbo && this.w === w && this.h === h) return;
    this.w = w;
    this.h = h;
    this.dispose();
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    this.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth);
    if (this.withFlag) {
      this.flagTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.flagTex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.flagTex, 0);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  dispose() {
    const gl = this.gl;
    if (this.fbo) gl.deleteFramebuffer(this.fbo);
    if (this.tex) gl.deleteTexture(this.tex);
    if (this.depth) gl.deleteRenderbuffer(this.depth);
    if (this.flagTex) gl.deleteTexture(this.flagTex);
    this.fbo = null;
    this.tex = null;
    this.flagTex = null;
    this.depth = null;
  }
}

/** Parses "#rrggbb" into 0–1 RGB, as the prototypes' ramps do. */
export const hex = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.substring(i, i + 2), 16) / 255) as [number, number, number];
