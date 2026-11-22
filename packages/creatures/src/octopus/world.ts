/*
  The deep: the seabed, the jar the octopus lives in, the rocks with their tube worms and the
  garden in front of the jar. Ported from experiments/creatures/worlds/octopus/index.html.
  World: x right, y away from the viewer, z up; 1 unit = 0.4 m on the drawing. The seabed is
  z = ground(x, y).
*/
import { DEG, Spring, clamp, lerp, smooth, sstep, v3, type Mat4, type Vec2, type Vec3 } from "../engine/math";

export const OS = 1.5; // the animal is drawn larger than life
export const UP: Vec3 = [0, 0, 1];
export const SIT_Z = 0.13 * OS;

/** A model matrix from a centre and two axes (x, y); z completes the frame. */
export function frame(c: readonly number[], x0: readonly number[], y0: readonly number[]): Mat4 {
  const y = v3.norm(y0), x = v3.norm(v3.sub(x0, v3.scale(y, v3.dot(x0, y)))), z = v3.cross(x, y);
  return new Float32Array([x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, c[0]!, c[1]!, c[2]!, 1]);
}
export const translate = (p: readonly number[]): Mat4 => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, p[0]!, p[1]!, p[2]!, 1]);

/** Rotates v about the unit axis k by angle a. */
export const rot = (v: readonly number[], k: readonly number[], a: number): Vec3 => {
  const c = Math.cos(a), s = Math.sin(a), d = v3.dot(k, v), x = v3.cross(k, v);
  return [v[0]! * c + x[0] * s + k[0]! * d * (1 - c), v[1]! * c + x[1] * s + k[1]! * d * (1 - c), v[2]! * c + x[2] * s + k[2]! * d * (1 - c)];
};

// ================================================================ where the body may go
export const BOUND = { x0: -2.05, x1: 2.1, y0: -0.5, y1: 1.25 };

// ================================================================ the jar: on its side, half sunk in the sand; s runs from its bottom to its mouth
const JA = -14 * DEG;
export const JAR = { o: [-1.56, 0.44] as Vec2, ax: [Math.cos(JA), Math.sin(JA)] as Vec2, R: 0.25, Rn: 0.17, L: 0.8, lip: 0.022, zc: 0.25 - 0.035 };
export const jarR = (s: number) =>
  s < 0.06 ? JAR.R - 0.06 + Math.sqrt(Math.max(0, 0.0036 - (0.06 - s) * (0.06 - s))) : s < 0.6 ? JAR.R : s < 0.7 ? lerp(JAR.R, JAR.Rn, smooth((s - 0.6) / 0.1)) : JAR.Rn;
export const jarAt = (s: number): Vec3 => [JAR.o[0] + JAR.ax[0] * s, JAR.o[1] + JAR.ax[1] * s, JAR.zc];
/** A point in the jar's frame: s along the axis, the radial offset and its length. */
export const jarLocal = (p: readonly number[]) => {
  const dx = p[0]! - JAR.o[0], dy = p[1]! - JAR.o[1], s = dx * JAR.ax[0] + dy * JAR.ax[1], c = jarAt(s);
  const rv: Vec3 = [p[0]! - c[0], p[1]! - c[1], p[2]! - c[2]];
  return { s, rv, rl: Math.hypot(rv[0], rv[1], rv[2]) };
};
export const MOUTH = jarAt(JAR.L);
export const PORCH: Vec2 = [MOUTH[0] + JAR.ax[0] * 0.34, MOUTH[1] + JAR.ax[1] * 0.34];
export const INSIDE = jarAt(0.6);
export const PEEK = jarAt(JAR.L + 0.1);
export const OUTSIDE = jarAt(JAR.L + 0.16);
export const JAR_FACE = Math.atan2(JAR.ax[1], JAR.ax[0]);

/** The sand: flat where the animal lives, rising into dunes behind, banked against the jar. */
export function ground(x: number, y: number) {
  const dx = x - JAR.o[0], dy = y - JAR.o[1], s = clamp(dx * JAR.ax[0] + dy * JAR.ax[1], 0, JAR.L * 0.85), ex = dx - JAR.ax[0] * s, ey = dy - JAR.ax[1] * s;
  return 0.07 * Math.exp(-(ex * ex + ey * ey) / 0.06) + sstep(1.1, 3.4, y) * 0.42 + 0.02 * Math.sin(x * 2.1 + y * 1.3) * sstep(0.9, 1.8, y) + 0.05 * Math.sin(x * 0.9 - y * 0.6) * sstep(1.6, 3, y);
}

// ================================================================ rocks: centre, radii, yaw, which rock mesh
export type Rock = [Vec3, Vec3, number, number];
export const ROCKS: Rock[] = [
  [[0.98, 0.64, 0.08], [0.44, 0.32, 0.3], 0.3, 0], [[1.42, 0.3, 0.04], [0.21, 0.17, 0.15], 1.1, 1], [[0.62, 0.98, 0.06], [0.27, 0.2, 0.19], 2.0, 1],
  [[-0.22, 0.9, 0.03], [0.15, 0.12, 0.1], 0.5, 0], [[0.34, -0.3, 0.01], [0.075, 0.062, 0.045], 0.9, 1], [[1.78, 0.9, 0.1], [0.32, 0.26, 0.27], 2.6, 0],
  [[-0.7, 1.95, 0.25], [0.75, 0.42, 0.48], 0.2, 1], [[1.05, 2.3, 0.35], [0.85, 0.5, 0.62], 1.4, 0], [[2.6, 1.6, 0.18], [0.5, 0.42, 0.42], 0.7, 1],
  [[-2.15, 1.25, 0.12], [0.5, 0.36, 0.36], 2.2, 0], [[-1.0, -0.05, 0.0], [0.06, 0.05, 0.035], 0.4, 1], [[2.05, -0.1, 0.02], [0.12, 0.1, 0.07], 1.7, 0],
];
export const NEAR_ROCKS = ROCKS.filter((r) => r[0][1] < 1.4);
/** A surface point of rock k in a direction, and its outward normal. */
export const rockPt = (k: number, d: readonly number[]) => {
  const [c, s] = ROCKS[k]!, n = v3.norm(d);
  return { p: [c[0] + n[0] * s[0], c[1] + n[1] * s[1], c[2] + n[2] * s[2]] as Vec3, n: v3.norm([n[0] / s[0], n[1] / s[1], n[2] / s[2]]) };
};
/** Keeps a point out of the rocks (by ellipsoid), with a margin. */
export function pushRocks(p: Vec3, m: number) {
  for (const [c, s] of NEAR_ROCKS) {
    const qx = (p[0] - c[0]) / (s[0] + m), qy = (p[1] - c[1]) / (s[1] + m), qz = (p[2] - c[2]) / (s[2] + m), L = Math.hypot(qx, qy, qz);
    if (L < 1 && L > 1e-5) { p[0] = c[0] + (qx / L) * (s[0] + m); p[1] = c[1] + (qy / L) * (s[1] + m); p[2] = c[2] + (qz / L) * (s[2] + m); }
  }
}

// ================================================================ tube worms on the big rocks: they snap shut when something comes close
export type Worm = { p: Vec3; n: Vec3; open: Spring; shutT: number };
export const makeWorms = (): Worm[] => [
  ...[[0.1, -0.5, 0.85], [-0.35, -0.55, 0.75], [0.45, -0.3, 0.84], [-0.1, -0.2, 0.97], [0.62, -0.62, 0.48], [-0.6, -0.6, 0.5], [0.25, 0.1, 0.96]].map((d) => ({ ...rockPt(0, d), open: new Spring(1, 7, 1), shutT: -9 })),
  ...[[-0.4, -0.6, 0.7], [0.3, -0.7, 0.62]].map((d) => ({ ...rockPt(1, d), open: new Spring(1, 7, 1), shutT: -9 })),
];

// ================================================================ the garden: what the octopus finds, arranged in an arc in front of its jar
export const GARDEN: Vec2[] = Array.from({ length: 14 }, (_, i): Vec2 => {
  const row = i < 8 ? 0 : 1, k = row ? i - 8 : i, n = row ? 6 : 8, a = JAR_FACE + (-1.15 + (2.3 * (k + 0.5)) / n) * (row ? 0.85 : 1), r = row ? 0.68 : 0.5;
  return [MOUTH[0] + Math.cos(a) * r, MOUTH[1] + Math.sin(a) * r];
}).filter(([x, y]) => jarLocal([x, y, 0.02]).s > JAR.L - 0.02 || jarLocal([x, y, 0.02]).rl > JAR.R + 0.12);
/** Shells already lying about: x, y, size. */
export const SHELLS0: Vec3[] = [[0.15, 0.22, 1.0], [1.3, -0.25, 0.8], [-0.55, -0.32, 1.1], [0.55, 0.42, 0.9], [-0.25, 0.48, 0.85]];
export const SHELL_Z = (s: number) => 0.016 * s;
