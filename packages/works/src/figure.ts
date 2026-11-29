/*
  Drawing like a figure artist: easing, looping keyframe tracks, smooth contours through
  landmarks, limbs with true lengths, hands, and the light on a form.
  Ported from the v7 prototype (scripts/mockups/the-works/v7/fig.js); the helpers no v7 scene
  uses were left behind.
*/
import type { V2 } from "./camera";
import type { Build, Paint, Painter } from "./band";

export const clamp = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x));
export const seg = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
export const smooth = (x: number): number => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
export const ease = (x: number): number => {
  x = clamp(x);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const easeOut = (x: number): number => 1 - Math.pow(1 - clamp(x), 3);
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
export const mix2 = (a: V2, b: V2, k: number): V2 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

/**
 * A looping keyframe track. keys: [[time, value], ...] where value is a number or a tuple.
 * Eases in-out between keys; wraps from the last key to the first over the loop.
 */
export function track<T extends number | readonly number[]>(keys: ReadonlyArray<readonly [number, T]>, loop: number): (t: number) => T {
  return (t) => {
    t = ((t % loop) + loop) % loop;
    let i = keys.length - 1;
    for (let k = 0; k < keys.length; k++) if (keys[k]![0] <= t) i = k;
    const a = keys[i]!, b = keys[(i + 1) % keys.length]!;
    const tb = b[0] <= a[0] ? b[0] + loop : b[0];
    const ta = a[0] > t ? a[0] - loop : a[0];
    const k = ease((t - ta) / (tb - ta || 1));
    const va = a[1], vb = b[1];
    if (typeof va === "number") return lerp(va, vb as number, k) as T;
    return (va as readonly number[]).map((v, j) => lerp(v, (vb as readonly number[])[j]!, k)) as unknown as T;
  };
}

/** Unit vector from p to q. */
export const dirOf = (p: V2, q: V2): V2 => {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  return [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
};

/** A smooth closed (or open) contour through landmark points (Catmull-Rom as cubic Béziers). */
export function contour(ctx: CanvasRenderingContext2D, pts: V2[], closed = true, tension = 0.5): void {
  const n = pts.length;
  const P = (i: number) => (closed ? pts[(i + n) % n]! : pts[Math.max(0, Math.min(n - 1, i))]!);
  ctx.moveTo(pts[0]![0], pts[0]![1]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const k = (tension / 3) * 2;
    ctx.bezierCurveTo(p1[0] + ((p2[0] - p0[0]) * k) / 2, p1[1] + ((p2[1] - p0[1]) * k) / 2, p2[0] - ((p3[0] - p1[0]) * k) / 2, p2[1] - ((p3[1] - p1[1]) * k) / 2, p2[0], p2[1]);
  }
  if (closed) ctx.closePath();
}

/** Two-bone IK: the elbow for a shoulder s and hand h with upper arm a and forearm b; bend = +1 / -1 picks the side. */
export function elbow(s: V2, h: V2, a: number, b: number, bend = 1): V2 {
  const dx = h[0] - s[0], dy = h[1] - s[1];
  const d = Math.hypot(dx, dy);
  const dd = Math.min(d, a + b - 0.5);
  const ang = Math.atan2(dy, dx);
  const A = Math.acos(Math.max(-1, Math.min(1, (a * a + dd * dd - b * b) / (2 * a * dd))));
  return [s[0] + Math.cos(ang + bend * A) * a, s[1] + Math.sin(ang + bend * A) * a];
}

/** A limb from shoulder through elbow to wrist as one tapered outline (widths at shoulder, elbow, wrist). */
export function limbPath(ctx: CanvasRenderingContext2D, s: V2, e: V2, w: V2, ws: number, we: number, ww: number): V2[] {
  // sample a smooth curve through the three joints
  const pts: V2[] = [];
  const ctl = [s, s, e, w, w];
  for (let sg = 1; sg <= 2; sg++) {
    const p0 = ctl[sg - 1]!, p1 = ctl[sg]!, p2 = ctl[sg + 1]!, p3 = ctl[sg + 2]!;
    for (let i = sg === 1 ? 0 : 1; i <= 10; i++) {
      const t = i / 10, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      pts.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  const n = pts.length, L: V2[] = [], R: V2[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(n - 1, i + 1)]!;
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    const u = i / (n - 1);
    const wd = (u < 0.5 ? ws + (we - ws) * (u / 0.5) : we + (ww - we) * ((u - 0.5) / 0.5)) / 2;
    const p = pts[i]!;
    L.push([p[0] - dy * wd, p[1] + dx * wd]);
    R.push([p[0] + dy * wd, p[1] - dx * wd]);
  }
  // n is 21 (two spans of samples), so L, R and pts all have first and last points
  const L0 = L[0]!, Ln = L[n - 1]!, R0 = R[0]!;
  ctx.moveTo(L0[0], L0[1]);
  for (const p of L) ctx.lineTo(p[0], p[1]);
  const end = pts[n - 1]!, a1 = Math.atan2(Ln[1] - end[1], Ln[0] - end[0]);
  ctx.arc(end[0], end[1], ww / 2, a1, a1 + Math.PI, true);
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(R[i]![0], R[i]![1]);
  const st = pts[0]!, a0 = Math.atan2(R0[1] - st[1], R0[0] - st[0]);
  ctx.arc(st[0], st[1], ws / 2, a0, a0 + Math.PI, true);
  ctx.closePath();
  return pts;
}

/** A hand: a tapered mitten along dir, with the thumb as a small lobe on one side. */
export function handShape(ctx: CanvasRenderingContext2D, wrist: V2, dir: V2, len: number, wid: number, thumb = 1): void {
  const a = Math.atan2(dir[1], dir[0]);
  const c = Math.cos(a), s = Math.sin(a);
  const P = (u: number, v: number): V2 => [wrist[0] + c * u - s * v, wrist[1] + s * u + c * v];
  contour(ctx, [P(-2, -wid * 0.42), P(len * 0.45, -wid * 0.55), P(len * 0.9, -wid * 0.32), P(len, 0), P(len * 0.85, wid * 0.3), P(len * 0.5, wid * 0.42 + thumb * 4), P(len * 0.2, wid * 0.5), P(-2, wid * 0.42)]);
}

const PINCH: V2[] = [[0, -36], [52, -42], [98, -38], [128, -30], [138, -16], [168, -8], [176, 2], [166, 9], [150, 12], [134, 24], [104, 36], [70, 40], [36, 40], [0, 36]];
const FLAT: V2[] = [[0, -38], [58, -44], [110, -42], [160, -34], [178, -20], [184, -2], [178, 16], [158, 26], [118, 34], [96, 46], [74, 54], [52, 50], [30, 42], [0, 38]];

/** A hand as an artist would block it in: palm, fingers, thumb, from a wrist along a direction.
 *  pose "pinch": thumb and index meet at the tip (holding a wire); "flat": fingers laid on a surface.
 *  k: px per mm; side: +1 / -1 puts the thumb on one side or the other. */
export function handPose(ctx: CanvasRenderingContext2D, wrist: V2, dir: V2, k: number, pose: "pinch" | "flat" = "flat", side = 1): void {
  const a = Math.atan2(dir[1], dir[0]), c = Math.cos(a), s = Math.sin(a);
  const P = (u: number, v: number): V2 => [wrist[0] + (c * u - s * v * side) * k, wrist[1] + (s * u + c * v * side) * k];
  contour(ctx, (pose === "pinch" ? PINCH : FLAT).map(([u, v]) => P(u, v)));
}

export type LitOpts = { hi?: number; lo?: number; body?: number; R?: number; rimW?: number; acc?: number };

/**
 * Paint a form lit by a point light: the whole shape in a falloff from the light, then (clipped to the
 * shape) the same shape pushed away from the light in a darker falloff, so a crisp rim of light stays
 * on the edge that faces it. centre: the form's middle; rimW: the rim's width.
 */
export function litForm(g: Painter, build: Build, centre: V2, light: V2, { hi = 0.9, lo = 0.1, body = 0.55, R = 220, rimW = 3, acc = 0 }: LitOpts = {}): void {
  const [lx, ly] = light;
  const rim: Paint = { radial: [lx, ly, R], stops: [[0, hi], [1, lo]], acc };
  const shade: Paint = { radial: [lx, ly, R], stops: [[0, hi * body], [1, lo * 0.6]], acc };
  g.fill(build, rim);
  let dx = centre[0] - lx, dy = centre[1] - ly;
  const d = Math.hypot(dx, dy) || 1;
  dx /= d;
  dy /= d;
  g.clipTo(build, () => {
    g.ctx.translate(dx * rimW, dy * rimW);
    g.fill(build, shade);
  });
}

/** A second light's rim: the band of the shape that faces `light`, painted in `paint` (w wide). */
export function rimLight(g: Painter, build: Build, centre: V2, light: V2, paint: Paint, w = 3): void {
  let dx = centre[0] - light[0], dy = centre[1] - light[1];
  const d = Math.hypot(dx, dy) || 1;
  dx /= d;
  dy /= d;
  g.clipTo(build, () => {
    const c = g.ctx;
    c.save();
    c.beginPath();
    c.rect(-2000, -2000, 4000, 4000);
    c.translate(dx * w, dy * w);
    build(c);
    c.translate(-dx * w, -dy * w);
    c.clip("evenodd");
    g.fill(build, paint);
    c.restore();
  });
}
