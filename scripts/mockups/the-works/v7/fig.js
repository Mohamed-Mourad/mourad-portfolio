// Shared drawing helpers: easing, keyframe tracks, tapered limbs and the abstract figure.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
export const ease = (x) => {
  x = clamp(x);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const lerp = (a, b, k) => a + (b - a) * k;
export const mix2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

/**
 * A looping keyframe track. keys: [[time, value], ...] where value is a number or an array of numbers.
 * Eases in-out between keys; wraps from the last key to the first over the loop.
 */
export function track(keys, loop) {
  return (t) => {
    t = ((t % loop) + loop) % loop;
    let i = keys.length - 1;
    for (let k = 0; k < keys.length; k++) if (keys[k][0] <= t) i = k;
    const a = keys[i], b = keys[(i + 1) % keys.length];
    const tb = b[0] <= a[0] ? b[0] + loop : b[0];
    const ta = a[0] > t ? a[0] - loop : a[0];
    const k = ease((t - ta) / (tb - ta || 1));
    const va = a[1], vb = b[1];
    return Array.isArray(va) ? va.map((v, j) => lerp(v, vb[j], k)) : lerp(va, vb, k);
  };
}

/** Points along a quadratic bezier a→b with control c. */
export function quad(a, c, b, n = 18) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
  return pts;
}

/** A tapered tube along a polyline, as a closed outline with round ends (w0 → w1 full widths). */
export function tubePath(ctx, pts, w0, w1) {
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    const w = lerp(w0, w1, i / (n - 1)) / 2;
    L.push([p[0] - dy * w, p[1] + dx * w]);
    R.push([p[0] + dy * w, p[1] - dx * w]);
  }
  const ang = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]);
  ctx.moveTo(...L[0]);
  for (const p of L) ctx.lineTo(...p);
  // round end at the tip: from L[n-1] round to R[n-1]
  const e = pts[n - 1], a1 = ang(e, L[n - 1]);
  ctx.arc(e[0], e[1], w1 / 2, a1, a1 + Math.PI, true);
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(...R[i]);
  const s = pts[0], a0 = ang(s, R[0]);
  ctx.arc(s[0], s[1], w0 / 2, a0, a0 + Math.PI, true);
  ctx.closePath();
}

/** A soft mitten hand: an ellipse along the forearm direction. */
export function handPath(ctx, at, dir, len = 11, wid = 7.5) {
  const a = Math.atan2(dir[1], dir[0]);
  ctx.ellipse(at[0] + Math.cos(a) * len * 0.35, at[1] + Math.sin(a) * len * 0.35, len / 2 + 1.5, wid / 2, a, 0, Math.PI * 2);
}

/** Unit vector from p to q. */
export const dirOf = (p, q) => {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  return [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
};

// ---- Drawing like a figure artist: smooth contours through landmarks, arms with true lengths, light.

/** A smooth closed (or open) contour through landmark points (Catmull-Rom as cubic Béziers). */
export function contour(ctx, pts, closed = true, tension = 0.5) {
  const n = pts.length;
  const P = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  ctx.moveTo(...pts[0]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const k = tension / 3 * 2;
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k / 2, p1[1] + (p2[1] - p0[1]) * k / 2, p2[0] - (p3[0] - p1[0]) * k / 2, p2[1] - (p3[1] - p1[1]) * k / 2, p2[0], p2[1]);
  }
  if (closed) ctx.closePath();
}

/** Two-bone IK: the elbow for a shoulder s and hand h with upper arm a and forearm b; bend = +1 / -1 picks the side. */
export function elbow(s, h, a, b, bend = 1) {
  const dx = h[0] - s[0], dy = h[1] - s[1];
  let d = Math.hypot(dx, dy);
  const dd = Math.min(d, a + b - 0.5);
  const ang = Math.atan2(dy, dx);
  const A = Math.acos(Math.max(-1, Math.min(1, (a * a + dd * dd - b * b) / (2 * a * dd))));
  return [s[0] + Math.cos(ang + bend * A) * a, s[1] + Math.sin(ang + bend * A) * a];
}

/** A limb from shoulder through elbow to wrist as one tapered outline (widths at shoulder, elbow, wrist). */
export function limbPath(ctx, s, e, w, ws, we, ww) {
  // sample a smooth curve through the three joints
  const pts = [];
  const ctl = [s, s, e, w, w];
  for (let seg = 1; seg <= 2; seg++) {
    const p0 = ctl[seg - 1], p1 = ctl[seg], p2 = ctl[seg + 1], p3 = ctl[seg + 2];
    for (let i = seg === 1 ? 0 : 1; i <= 10; i++) {
      const t = i / 10, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      pts.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.hypot(dx, dy) || 1;
    dx /= d; dy /= d;
    const u = i / (n - 1);
    const wd = (u < 0.5 ? ws + (we - ws) * (u / 0.5) : we + (ww - we) * ((u - 0.5) / 0.5)) / 2;
    L.push([pts[i][0] - dy * wd, pts[i][1] + dx * wd]);
    R.push([pts[i][0] + dy * wd, pts[i][1] - dx * wd]);
  }
  ctx.moveTo(...L[0]);
  for (const p of L) ctx.lineTo(...p);
  const end = pts[n - 1], a1 = Math.atan2(L[n - 1][1] - end[1], L[n - 1][0] - end[0]);
  ctx.arc(end[0], end[1], ww / 2, a1, a1 + Math.PI, true);
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(...R[i]);
  const st = pts[0], a0 = Math.atan2(R[0][1] - st[1], R[0][0] - st[0]);
  ctx.arc(st[0], st[1], ws / 2, a0, a0 + Math.PI, true);
  ctx.closePath();
  return pts;
}

/** A hand: a tapered mitten along dir, with the thumb as a small lobe on one side. */
export function handShape(ctx, wrist, dir, len, wid, thumb = 1) {
  const a = Math.atan2(dir[1], dir[0]);
  const c = Math.cos(a), s = Math.sin(a);
  const P = (u, v) => [wrist[0] + c * u - s * v, wrist[1] + s * u + c * v];
  contour(ctx, [P(-2, -wid * 0.42), P(len * 0.45, -wid * 0.55), P(len * 0.9, -wid * 0.32), P(len, 0), P(len * 0.85, wid * 0.3), P(len * 0.5, wid * 0.42 + thumb * 4), P(len * 0.2, wid * 0.5), P(-2, wid * 0.42)]);
}

/**
 * Paint a form lit by a point light: the whole shape in a falloff from the light, then (clipped to the
 * shape) the same shape pushed away from the light in a darker falloff, so a crisp rim of light stays
 * on the edge that faces it. centre: the form's middle; rimW: the rim's width.
 */
export function litForm(g, build, centre, light, { hi = 0.9, lo = 0.1, body = 0.55, R = 220, rimW = 3, acc = 0 } = {}) {
  const [lx, ly] = light;
  const rim = { radial: [lx, ly, R], stops: [[0, hi], [1, lo]], acc };
  const shade = { radial: [lx, ly, R], stops: [[0, hi * body], [1, lo * 0.6]], acc };
  g.fill(build, rim);
  let dx = centre[0] - lx, dy = centre[1] - ly;
  const d = Math.hypot(dx, dy) || 1;
  dx /= d; dy /= d;
  g.clipTo(build, () => {
    g.ctx.translate(dx * rimW, dy * rimW);
    g.fill(build, shade);
  });
}

/** A second light's rim: the band of the shape that faces `light`, painted in `paint` (w wide). */
export function rimLight(g, build, centre, light, paint, w = 3) {
  let dx = centre[0] - light[0], dy = centre[1] - light[1];
  const d = Math.hypot(dx, dy) || 1;
  dx /= d; dy /= d;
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

/** A hand as an artist would block it in: palm, fingers, thumb, from a wrist along a direction.
 *  pose "pinch": thumb and index meet at the tip (holding a wire); "flat": fingers laid on a surface.
 *  k: px per mm; side: +1 / -1 puts the thumb on one side or the other. */
export function handPose(ctx, wrist, dir, k, pose = "flat", side = 1) {
  const a = Math.atan2(dir[1], dir[0]), c = Math.cos(a), s = Math.sin(a);
  const P = (u, v) => [wrist[0] + (c * u - s * v * side) * k, wrist[1] + (s * u + c * v * side) * k];
  const pts =
    pose === "pinch"
      ? [[0, -36], [52, -42], [98, -38], [128, -30], [138, -16], [168, -8], [176, 2], [166, 9], [150, 12], [134, 24], [104, 36], [70, 40], [36, 40], [0, 36]]
      : [[0, -38], [58, -44], [110, -42], [160, -34], [178, -20], [184, -2], [178, 16], [158, 26], [118, 34], [96, 46], [74, 54], [52, 50], [30, 42], [0, 38]];
  contour(ctx, pts.map(([u, v]) => P(u, v)));
}
