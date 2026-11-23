/*
  Math shared by every creature, ported from the prototypes in experiments/creatures/. Only what
  is identical across all three lives here. Matrices are column-major Float32Array(16), as GL wants.
*/

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
export type Vec4 = [number, number, number, number];
export type Mat4 = Float32Array;

export const DEG = Math.PI / 180;
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Hermite step between two edges, like GLSL smoothstep. */
export const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * Frame-rate independence. A prototype that blended by a fraction `f` per frame (tuned at
 * 60 Hz) blends by `follow60(f, dt)` per step: identical at 60 Hz, the same speed at 30 or 120.
 */
export const follow60 = (f: number, dt: number) => 1 - Math.pow(1 - f, 60 * dt);
/** A blend at a rate per second: 1 − e^(−rate·dt). */
export const follow = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

export const v3 = {
  sub: (a: readonly number[], b: readonly number[]): Vec3 => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!],
  add: (a: readonly number[], b: readonly number[]): Vec3 => [a[0]! + b[0]!, a[1]! + b[1]!, a[2]! + b[2]!],
  scale: (a: readonly number[], s: number): Vec3 => [a[0]! * s, a[1]! * s, a[2]! * s],
  len: (a: readonly number[]) => Math.hypot(a[0]!, a[1]!, a[2]!),
  lerp: (a: readonly number[], b: readonly number[], t: number): Vec3 => [lerp(a[0]!, b[0]!, t), lerp(a[1]!, b[1]!, t), lerp(a[2]!, b[2]!, t)],
  norm: (a: readonly number[]): Vec3 => {
    const l = Math.hypot(a[0]!, a[1]!, a[2]!) || 1;
    return [a[0]! / l, a[1]! / l, a[2]! / l];
  },
  cross: (a: readonly number[], b: readonly number[]): Vec3 => [
    a[1]! * b[2]! - a[2]! * b[1]!,
    a[2]! * b[0]! - a[0]! * b[2]!,
    a[0]! * b[1]! - a[1]! * b[0]!,
  ],
  dot: (a: readonly number[], b: readonly number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!,
};

const m = (values: number[]): Mat4 => new Float32Array(values);

export const M4 = {
  mul(a: Mat4, b: Mat4): Mat4 {
    const o = new Float32Array(16);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += a[i + 4 * k]! * b[k + 4 * j]!;
        o[i + 4 * j] = s;
      }
    return o;
  },
  persp(fovy: number, asp: number, n: number, f: number): Mat4 {
    const t = 1 / Math.tan(fovy / 2);
    return m([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]);
  },
  ortho(l: number, r: number, b: number, t: number, n: number, f: number): Mat4 {
    return m([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]);
  },
  lookAt(e: readonly number[], c: readonly number[], up: readonly number[]): Mat4 {
    const z = v3.norm(v3.sub(e, c));
    const x = v3.norm(v3.cross(up, z));
    const y = v3.cross(z, x);
    return m([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -v3.dot(x, e), -v3.dot(y, e), -v3.dot(z, e), 1]);
  },
  T: (x: number, y: number, z: number): Mat4 => m([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  rz: (a: number): Mat4 => {
    const c = Math.cos(a), s = Math.sin(a);
    return m([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  },
  rx: (a: number): Mat4 => {
    const c = Math.cos(a), s = Math.sin(a);
    return m([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
  },
  ry: (a: number): Mat4 => {
    const c = Math.cos(a), s = Math.sin(a);
    return m([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
  },
  /** A point through the matrix with w = 1, returning all four components (the butterfly's apply). */
  apply(a: Mat4, p: readonly number[]): Vec4 {
    const x = p[0]!, y = p[1]!, z = p[2]!;
    return [
      a[0]! * x + a[4]! * y + a[8]! * z + a[12]!,
      a[1]! * x + a[5]! * y + a[9]! * z + a[13]!,
      a[2]! * x + a[6]! * y + a[10]! * z + a[14]!,
      a[3]! * x + a[7]! * y + a[11]! * z + a[15]!,
    ];
  },
  /** A point through the matrix with w = 1, returning x, y, z (the spider's and octopus's apply). */
  apply3(a: Mat4, p: readonly number[]): Vec3 {
    const x = p[0]!, y = p[1]!, z = p[2]!;
    return [a[0]! * x + a[4]! * y + a[8]! * z + a[12]!, a[1]! * x + a[5]! * y + a[9]! * z + a[13]!, a[2]! * x + a[6]! * y + a[10]! * z + a[14]!];
  },
  apply4(a: Mat4, p: readonly number[]): Vec4 {
    const x = p[0]!, y = p[1]!, z = p[2]!, w = p[3]!;
    return [0, 1, 2, 3].map((i) => a[i]! * x + a[4 + i]! * y + a[8 + i]! * z + a[12 + i]! * w) as Vec4;
  },
  inv(a: Mat4): Mat4 {
    const o = new Float32Array(16);
    const a00 = a[0]!, a01 = a[1]!, a02 = a[2]!, a03 = a[3]!, a10 = a[4]!, a11 = a[5]!, a12 = a[6]!, a13 = a[7]!;
    const a20 = a[8]!, a21 = a[9]!, a22 = a[10]!, a23 = a[11]!, a30 = a[12]!, a31 = a[13]!, a32 = a[14]!, a33 = a[15]!;
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11;
    const b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12, b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30;
    const b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    const det = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
    o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
    o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
    o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
    o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
    o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
    o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
    o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
    o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
    o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
    o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
    o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
    o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
    o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
    o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
    o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
    o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
    return o;
  },
};

/** The prototypes' Park–Miller generator. Each creature seeds its own, so stills are repeatable. */
export function prng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** A critically-damped-ish spring, sub-stepped so it is stable at any frame time. */
export class Spring {
  x: number;
  v = 0;
  target: number;
  omega: number;
  zeta: number;
  constructor(x = 0, omega = 6, zeta = 0.9) {
    this.x = x;
    this.target = x;
    this.omega = omega;
    this.zeta = zeta;
  }
  set(t: number, w?: number, z?: number) {
    this.target = t;
    if (w) this.omega = w;
    if (z) this.zeta = z;
  }
  step(dt: number) {
    const n = Math.max(1, Math.ceil((dt * this.omega) / 0.25));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = this.omega * this.omega * (this.target - this.x) - 2 * this.zeta * this.omega * this.v;
      this.v += a * h;
      this.x += this.v * h;
    }
  }
  snap() {
    this.x = this.target;
    this.v = 0;
  }
  settled(e = 2e-3) {
    return Math.abs(this.v) < e && Math.abs(this.target - this.x) < e;
  }
}

/**
 * The card's band projection (06, section 1). A creature frames its camera for the band (the
 * card's bottom `bandH` px, full width), exactly as its prototype framed the card slot. The canvas
 * is the whole card, `h` tall: this remaps clip-space y so the band sits at the canvas foot and
 * the same frustum continues up behind the text (y' = a·y + (a − 1)·w, a = bandH / h). With
 * bandH = h (stage mode) it is the identity.
 * `pan` (canvas CSS px, `w` the canvas width) is the frame follow of 06's founder review: a lens
 * shift, so the picture slides under the card without changing the view, the way a camera
 * operator's frame follows the animal (x right, y down). Returns bandProjection · vp.
 */
export function bandProjection(vp: Mat4, h: number, bandH: number, pan: { x: number; y: number } = { x: 0, y: 0 }, w = 1): Mat4 {
  const a = bandH / Math.max(1, h);
  const sx = (2 * pan.x) / Math.max(1, w);
  const sy = (-2 * pan.y) / Math.max(1, h);
  if (Math.abs(a - 1) < 1e-6 && !sx && !sy) return vp;
  const r = new Float32Array([1, 0, 0, 0, 0, a, 0, 0, 0, 0, 1, 0, sx, a - 1 + sy, 0, 1]);
  return M4.mul(r, vp);
}

/**
 * Where the striation lines are phased from, in device px: the card's centre, rounded down to a
 * whole CSS px, so it matches the still (anchored at round(down, 50% − 512px)) on odd-width cards.
 */
export const lineOrigin = (w: number, dpr: number) => Math.floor(w / 2) * dpr;

/** Projects a world point to canvas CSS px: [x, y, clip w]. */
export function project(vp: Mat4, p: readonly number[], w: number, h: number): Vec3 {
  const x = vp[0]! * p[0]! + vp[4]! * p[1]! + vp[8]! * p[2]! + vp[12]!;
  const y = vp[1]! * p[0]! + vp[5]! * p[1]! + vp[9]! * p[2]! + vp[13]!;
  const ww = vp[3]! * p[0]! + vp[7]! * p[1]! + vp[11]! * p[2]! + vp[15]!;
  return [((x / ww) * 0.5 + 0.5) * w, (1 - ((y / ww) * 0.5 + 0.5)) * h, ww];
}

/** The world ray under a canvas point (CSS px): its near and far points. */
export function ray(vp: Mat4, x: number, y: number, w: number, h: number): [Vec3, Vec3] {
  const inv = M4.inv(vp);
  const nx = (x / w) * 2 - 1;
  const ny = 1 - (y / h) * 2;
  const a = M4.apply4(inv, [nx, ny, -1, 1]);
  const b = M4.apply4(inv, [nx, ny, 1, 1]);
  return [
    [a[0] / a[3], a[1] / a[3], a[2] / a[3]],
    [b[0] / b[3], b[1] / b[3], b[2] / b[3]],
  ];
}
