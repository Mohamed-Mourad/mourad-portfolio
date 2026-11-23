/*
  The robotics bench (Robotics): constants, geometry and small helpers, ported from
  experiments/creatures/worlds/spider/index.html. World: x right, y away from the viewer, z up;
  the bench top is z = 0 (1 unit = 0.25 m on the drawing).
  Card-only additions (06-creature-worlds.md, section 1): the overscan extents (EXT) the drawing
  extends the lab to, and the bench lamp's falloff that darkens it up the wall and toward its ends.
*/
import { DEG, clamp, smooth, v3, type Mat4, type Vec2, type Vec3 } from "../engine/math";

export type P2 = readonly [number, number] | readonly number[];

export const BENCH = { x: 1.45, yF: -0.6, yB: 0.62 };
export const BOARD = { c: [-0.3, -0.2] as Vec2, hw: 0.3, hd: 0.11, h: 0.03 };
export const SOCKETS: Vec3[] = [0, 1, 2, 3, 4].map((i) => [BOARD.c[0] - 0.2 + i * 0.1, BOARD.c[1] + 0.02, BOARD.h]);
export const DOCK = { c: [-1.0, 0.26] as Vec2, r: 0.2 };
export const MOTOR = { c: [1.02, -0.12] as Vec2, r: 0.055, h: 0.12 };
export const BUTTON: Vec2 = [0.8, -0.24];
// the arm stands on a pedestal behind the bench: nothing of it is on the bench but what reaches down to work
export const ARMB = { c: [0.05, 0.78] as Vec2, l1: 0.62, l2: 0.58, ped: 0.42 };
export const BIN = { c: [0.62, 0.43] as Vec2, hw: 0.135, hd: 0.075, h: 0.045 };
export const BIN_SLOTS: Vec3[] = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [BIN.c[0] - 0.09 + (i % 4) * 0.06, BIN.c[1] - 0.03 + Math.floor(i / 4) * 0.06, 0.01]);
export const PAD: Vec2 = [0.12, 0.12];

/** Something you can point at, with where the spider stands to look at it. */
export type Poi = { name: string; at: Vec3; r: number; key?: string };
export const POI: Record<string, Poi> = {
  board: { name: "breadboard", at: [BOARD.c[0], BOARD.c[1], 0.04], r: 0.3 },
  dock: { name: "charging dock", at: [DOCK.c[0], DOCK.c[1], 0.02], r: 0.22 },
  motor: { name: "DC motor", at: [MOTOR.c[0], MOTOR.c[1], 0.1], r: 0.16 },
  button: { name: "push button", at: [BUTTON[0], BUTTON[1], 0.03], r: 0.07 },
  arm: { name: "arm A-1", at: [ARMB.c[0], BENCH.yB - 0.05, 0.3], r: 0.2 },
  bin: { name: "parts bin", at: [BIN.c[0], BIN.c[1], 0.05], r: 0.16 },
  pad: { name: "hand-off pad", at: [PAD[0], PAD[1], 0.01], r: 0.08 },
};
/** Machines on the bench the feet and the body keep clear of: centre and radius. */
export type Obst = [P2, number];
export const OBST: Obst[] = [[[BUTTON[0], BUTTON[1]], 0.04], [BIN.c, 0.15]];
export const UP: Vec3 = [0, 0, 1];

// ---- the spider's build: legs are hip angle from forward (deg), foot angle, foot radius, femur, tibia, tarsus
export const SS = 1.2; // the unit is drawn larger than life so it carries the bench
export const LEGDEF: Array<[number, number, number, number, number, number]> = [[30, 32, 0.5, 0.22, 0.26, 0.07], [66, 68, 0.46, 0.2, 0.24, 0.065], [112, 114, 0.45, 0.2, 0.235, 0.065], [150, 150, 0.5, 0.22, 0.26, 0.07]].map(([a, b, R, l1, l2, l3]) => [a!, b!, R! * SS, l1! * SS, l2! * SS, l3! * SS]);
export const RIDE = 0.15 * SS; // body height when walking
/**
 * Stop (prompt 05): the centre of the bench under the card camera's default framing, where a
 * stopped spider stands facing the viewer (yaw −90°), eyes dimmed. Also the still and the mount pose.
 */
export const STOP_AT: Vec2 = [0, -0.2]; // in front of the arm's pedestal, so the two silhouettes stay apart (06, prompt 05 review)
export const STOP_FACE = -Math.PI / 2;
export const STOP_EYES = 0.3;
/**
 * The walk to the mark (prompt 05, gate 6): at the prototype's own maxima, never past them: its
 * chase speed (0.62 units/s) and its fastest body turn (the dance, 3.2 rad/s). Normal walking is
 * 0.34 and 1.9; the stop uses the chase's pace so it is home within 4 s from anywhere on the bench.
 */
export const STOP_WALK = { speed: 0.62, turn: 3.2 };
/** Card frame (prompt 05): the spider's reach from its centre (feet at full spread, foot pads), world units. */
export const BODY_REACH = 0.7;

// ---- the wall behind (2D, under the engraving) and the bench's drawing
export const WY = BENCH.yB + 0.32;
export const WT = 1.45;
export const SHELF_Z = 1.02;
/**
 * Card (review): the shelf and its nine bins drop 0.33 (1.02 → 0.69) so the bins' tops clear the
 * band's top by ≥ 24 px at every parallax (they read as a rule under the subdomain row); the tools
 * and the solder coil drop 0.24 with them so the shelf does not cut through their hooks.
 */
export const SHELF_Z_CARD = 0.69;
export const TOOLS_DZ_CARD = -0.24;

/**
 * Card overscan (06, section 1). The furthest the card camera sees, at every card width from 272
 * to 1024 px, height 380 to 520 px, and parallax az ±6°, el ±3° (measured from the camera):
 * the bench's front edge |x| ≤ 3.85, the wall |x| ≤ 5.31 and z ≤ 3.17, the floor under the bench
 * |x| ≤ 4.40, y ≥ −0.09. Each is extended with ≥ 25% margin; the lab's ends fade out in the
 * lamp's falloff (LAMP) inside the margin, beyond what any card shows.
 */
export const EXT = { bench: 9, wallX: 9, wallZ: 4.2, floorZ: -0.9, floorY0: -1.6, floorX: 9 };
/** Card (review): the bench front face's tone, so the lit centre leads and the slab does not read as an even stripe. */
export const BENCH_FRONT = 0.7;
/** The floor under the bench keeps its coverage to the card's sides (its fade is past anything a card shows). */
export const FLOOR_FADE = [7.6, 8.6] as const;
/** The bench lamp's falloff: along the bench (|x| from x0 to x1; review: 1.7–6.6 → 1.2–3.5, lit in the centre) and up the wall (z from z0 to z1, down to 1 − zDrop). */
export const LAMP = { x0: 1.2, x1: 3.5, xKeep: 0.25, end0: 4.6, end1: 6.6, z0: 1.25, z1: 2.8, zDrop: 0.85, wallX0: 7.6, wallX1: 8.6 };
/** The 2D layer's falloff (wall dots, shelf, seams, bench edge): the same lamp, kept faintly visible up the wall. */
export const lamp2d = (x: number, z: number) => {
  const ax = Math.abs(x), s = (a: number, b: number, v: number) => smooth(clamp((v - a) / (b - a), 0, 1));
  return (1 - (1 - LAMP.xKeep) * s(LAMP.x0, LAMP.x1, ax)) * (1 - s(LAMP.end0, LAMP.end1, ax)) * (1 - 0.72 * s(LAMP.z0, LAMP.z1, z));
};

/**
 * Blink rates (06, section 6): frames per second of each on/off pattern. The prototype's boot
 * (10, i.e. 5 Hz), reboot (12 per 1.4 s, 4.3 Hz) and QC check (7, 3.5 Hz) blink faster than three
 * flashes a second; in a card they are slowed to 3 Hz. The stage keeps the prototype's.
 */
export type Blink = { boot: number; reboot: number; qc: number };
export const BLINK_STAGE: Blink = { boot: 10, reboot: 12, qc: 7 };
export const BLINK_CARD: Blink = { boot: 6, reboot: 8.4, qc: 6 };

// ---- helpers
export { DEG };
export const d2 = (a: P2, b: P2) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);
export const rot = (v: Vec3, k: Vec3, a: number): Vec3 => {
  const c = Math.cos(a), s = Math.sin(a), d = v3.dot(k, v), x = v3.cross(k, v);
  return [v[0] * c + x[0] * s + k[0] * d * (1 - c), v[1] * c + x[1] * s + k[1] * d * (1 - c), v[2] * c + x[2] * s + k[2] * d * (1 - c)];
};
/** Servo-like easing: smooth start, firm stop. */
export const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** Closest distance between segments p1-q1 and p2-q2. */
export function segDist(p1: Vec3, q1: Vec3, p2: Vec3, q2: Vec3) {
  const d1 = v3.sub(q1, p1), dv = v3.sub(q2, p2), r = v3.sub(p1, p2), a = v3.dot(d1, d1), e = v3.dot(dv, dv), f = v3.dot(dv, r);
  let s: number, u: number;
  if (a < 1e-9 && e < 1e-9) return v3.len(r);
  if (a < 1e-9) { s = 0; u = clamp(f / e, 0, 1); }
  else {
    const c = v3.dot(d1, r);
    if (e < 1e-9) { u = 0; s = clamp(-c / a, 0, 1); }
    else {
      const b = v3.dot(d1, dv), den = a * e - b * b; s = den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0; u = (b * s + f) / e;
      if (u < 0) { u = 0; s = clamp(-c / a, 0, 1); } else if (u > 1) { u = 1; s = clamp((b - c) / a, 0, 1); }
    }
  }
  return v3.len(v3.sub(v3.add(p1, v3.scale(d1, s)), v3.add(p2, v3.scale(dv, u))));
}

/** A two-bone reach from A toward T with segment lengths l1, l2; the joint bends toward `bend`. */
export function ik2(A: Vec3, T: Vec3, l1: number, l2: number, bend: Vec3): [Vec3, Vec3] {
  let u = v3.sub(T, A), d = v3.len(u); u = v3.scale(u, 1 / (d || 1)); d = clamp(d, Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3);
  const n = v3.norm(v3.sub(bend, v3.scale(u, v3.dot(bend, u)))), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return [v3.add(A, v3.add(v3.scale(u, a), v3.scale(n, h))), v3.add(A, v3.scale(u, d))];
}

/** A model matrix from a centre and two axes (x, y); z completes the frame. */
export function frame(c: readonly number[], xIn: readonly number[], yIn: readonly number[]): Mat4 {
  const y = v3.norm(yIn), x = v3.norm(v3.sub(xIn, v3.scale(y, v3.dot(xIn, y)))), z = v3.cross(x, y);
  return new Float32Array([x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, c[0]!, c[1]!, c[2]!, 1]);
}
