/*
  A small pinhole camera for the props, so every edge in a scene shares one perspective.
  World units are millimetres; y is up. Screen space is the band's (x from its centre, y down).
  Ported from the v7 prototype (scripts/mockups/the-works/v7/p3.js) unchanged.
*/

export type V3 = [number, number, number];
export type V2 = [number, number];
/** A projected point: band x, band y, and the scale there (px per mm). */
export type Proj = [number, number, number];
/** Four corners of a face, in order round it. */
export type Quad = [V3, V3, V3, V3];
/** The eight corners of a box: the base four, then the top four, each round in the same order. */
export type Box = [V3, V3, V3, V3, V3, V3, V3, V3];

/** Array.map over a fixed-length tuple, keeping its length in the type. */
export const mapT = <T extends readonly unknown[], U>(xs: T, f: (x: T[number]) => U) => xs.map((x) => f(x)) as { -readonly [K in keyof T]: U };

export type Camera = { eye: V3; f: V3; r: V3; u: V3; focal: number; cy: number };

export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len3 = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => mul(a, 1 / (len3(a) || 1));
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

export function camera(eye: V3, target: V3, focal: number, cy: number): Camera {
  const f = norm(sub(target, eye));
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  return { eye, f, r, u, focal, cy };
}

/** World point → band point [x, y] and the scale (px per mm) there. */
export function project(cam: Camera, p: V3): Proj {
  const d = sub(p, cam.eye);
  const z = dot(d, cam.f);
  return [(cam.focal * dot(d, cam.r)) / z, cam.cy - (cam.focal * dot(d, cam.u)) / z, cam.focal / z];
}

/** Band point at depth z (along the view axis) → world point. */
export function unproject(cam: Camera, x: number, y: number, z: number): V3 {
  const rx = (x * z) / cam.focal, uy = ((cam.cy - y) * z) / cam.focal;
  return add(add(add(cam.eye, mul(cam.f, z)), mul(cam.r, rx)), mul(cam.u, uy));
}

/** A frame: origin c, turned by angle a about y. local(x, y, z) → world. */
export type Frame = (x: number, y: number, z: number) => V3;
export function frame(c: V3, a: number): Frame {
  const ca = Math.cos(a), sa = Math.sin(a);
  return (x, y, z) => [c[0] + x * ca - z * sa, c[1] + y, c[2] + x * sa + z * ca];
}

/** The eight corners of a box in a frame (centre cx, cz; base y0; size w × h × d). */
export function boxPts(F: Frame, cx: number, cz: number, w: number, h: number, d: number, y0 = 0): Box {
  const P: V3[] = [];
  for (const y of [y0, y0 + h])
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) P.push(F(cx + (sx * w) / 2, y, cz + (sz * d) / 2));
  return P as Box; // 2 levels × 4 corners
}

export type Face = [name: "top" | "back" | "right" | "front" | "left", quad: Quad];

/** The faces of a box that face the camera, far to near. */
export function boxFaces(cam: Camera, P: Box): Face[] {
  const faces: Face[] = [
    ["top", [P[4], P[5], P[6], P[7]]],
    ["back", [P[0], P[1], P[5], P[4]]],
    ["right", [P[1], P[2], P[6], P[5]]],
    ["front", [P[2], P[3], P[7], P[6]]],
    ["left", [P[3], P[0], P[4], P[7]]],
  ];
  const ctr = P.reduce<V3>((s, p) => add(s, mul(p, 1 / 8)), [0, 0, 0]);
  return faces.filter(([, q]) => {
    const n = cross(sub(q[1], q[0]), sub(q[3], q[0]));
    const fc = q.reduce<V3>((s, p) => add(s, mul(p, 0.25)), [0, 0, 0]);
    const out = dot(n, sub(fc, ctr)) > 0 ? n : mul(n, -1);
    return dot(out, sub(cam.eye, fc)) > 0;
  });
}

/** Path of projected world points. */
export function path3(cam: Camera, ctx: CanvasRenderingContext2D, pts: V3[], close = true): void {
  pts.forEach((p, i) => {
    const [x, y] = project(cam, p);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  if (close) ctx.closePath();
}

/** Two-bone IK in 3D: shoulder s, wrist w, lengths a, b; the elbow bends toward `pole`. */
export function elbow3(s: V3, w: V3, a: number, b: number, pole: V3): V3 {
  const d = sub(w, s);
  const L = len3(d);
  const Lc = Math.min(L, a + b - 1);
  const dir = norm(d);
  const x = (a * a - b * b + Lc * Lc) / (2 * Lc);
  const h = Math.sqrt(Math.max(0, a * a - x * x));
  const pv = sub(pole, s);
  const perp = norm(sub(pv, mul(dir, dot(pv, dir))));
  return add(add(s, mul(dir, x)), mul(perp, h));
}
