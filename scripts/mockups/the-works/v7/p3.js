// A small pinhole camera for the props, so every edge on the desk shares one perspective.
// World units are millimetres; y is up. Screen space is the band's (x from its centre, y down).

export function camera(eye, target, focal, cy) {
  const f = norm(sub(target, eye));
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  return { eye, f, r, u, focal, cy };
}
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
export const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** World point → band point [x, y] and the scale (px per mm) there. */
export function project(cam, p) {
  const d = sub(p, cam.eye);
  const z = dot(d, cam.f);
  return [(cam.focal * dot(d, cam.r)) / z, cam.cy - (cam.focal * dot(d, cam.u)) / z, cam.focal / z];
}

/** A frame on the desk: origin c, turned by angle a about y. local(x, y, z) → world. */
export function frame(c, a) {
  const ca = Math.cos(a), sa = Math.sin(a);
  return (x, y, z) => [c[0] + x * ca - z * sa, c[1] + y, c[2] + x * sa + z * ca];
}

/** The eight corners of a box in a frame (centre cx, cz; base y0; size w × h × d). */
export function boxPts(F, cx, cz, w, h, d, y0 = 0) {
  const P = [];
  for (const y of [y0, y0 + h]) for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(F(cx + (sx * w) / 2, y, cz + (sz * d) / 2));
  return P;
}
/** The faces of a box that face the camera, far to near: [name, four world points]. */
export function boxFaces(cam, P) {
  const faces = [
    ["top", [P[4], P[5], P[6], P[7]]],
    ["back", [P[0], P[1], P[5], P[4]]],
    ["right", [P[1], P[2], P[6], P[5]]],
    ["front", [P[2], P[3], P[7], P[6]]],
    ["left", [P[3], P[0], P[4], P[7]]],
  ];
  const ctr = P.reduce((s, p) => add(s, mul(p, 1 / 8)), [0, 0, 0]);
  return faces.filter(([, q]) => {
    const n = cross(sub(q[1], q[0]), sub(q[3], q[0]));
    const fc = q.reduce((s, p) => add(s, mul(p, 0.25)), [0, 0, 0]);
    const out = dot(n, sub(fc, ctr)) > 0 ? n : mul(n, -1);
    return dot(out, sub(cam.eye, fc)) > 0;
  });
}
/** Path of projected world points. */
export function path3(cam, ctx, pts, close = true) {
  pts.forEach((p, i) => {
    const [x, y] = project(cam, p);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  if (close) ctx.closePath();
}

/** Two-bone IK in 3D: shoulder s, wrist w, lengths a, b; the elbow bends toward `pole`. */
export function elbow3(s, w, a, b, pole) {
  const d = sub(w, s);
  let L = Math.hypot(...d);
  const Lc = Math.min(L, a + b - 1);
  const dir = norm(d);
  const x = (a * a - b * b + Lc * Lc) / (2 * Lc);
  const h = Math.sqrt(Math.max(0, a * a - x * x));
  const pv = sub(pole, s);
  const perp = norm(sub(pv, mul(dir, dot(pv, dir))));
  return add(add(s, mul(dir, x)), mul(perp, h));
}
