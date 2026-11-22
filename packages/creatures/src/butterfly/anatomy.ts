/*
  The butterfly's anatomy and its pattern painter, ported unchanged from
  experiments/creatures/butterfly/index.html. Right wing; u along the span, v along the body,
  head at v < 0.
*/
import { clamp, type Vec3 } from "../engine/math";

export type Pt = readonly [number, number];
export type WingKind = "fore" | "hind";

export const FORE: readonly Pt[] = [[0.03,-0.10],[0.20,-0.33],[0.45,-0.52],[0.72,-0.64],[0.90,-0.62],[0.97,-0.50],[0.90,-0.34],[0.78,-0.18],[0.60,-0.06],[0.38,0.00],[0.14,0.02],[0.04,-0.02]];
export const HIND: readonly Pt[] = [[0.04,0.02],[0.22,0.00],[0.48,0.05],[0.66,0.17],[0.70,0.32],[0.62,0.46],[0.54,0.56],[0.50,0.70],[0.47,0.84],[0.42,0.85],[0.41,0.70],[0.36,0.60],[0.22,0.52],[0.10,0.38],[0.04,0.20]];
const FORE_VEINS: readonly Pt[] = [[0.70,-0.62],[0.88,-0.55],[0.93,-0.42],[0.84,-0.27],[0.66,-0.10],[0.44,-0.01]];
const HIND_VEINS: readonly Pt[] = [[0.62,0.20],[0.67,0.34],[0.57,0.50],[0.46,0.72],[0.31,0.57],[0.17,0.45]];
const FORE_SPOTS: readonly Pt[] = [[0.84,-0.55],[0.88,-0.45],[0.83,-0.33],[0.73,-0.21],[0.58,-0.11]];
const HIND_SPOTS: readonly Pt[] = [[0.60,0.24],[0.61,0.36],[0.42,0.62],[0.30,0.50]];
export const WING: Record<WingKind, { umax: number; v0: number; v1: number; vc: number }> = {
  fore: { umax: 1.0, v0: -0.70, v1: 0.08, vc: -0.30 },
  hind: { umax: 0.75, v0: -0.04, v1: 0.90, vc: 0.35 },
};
/** Slim, stylised body: [scale, offset, tone] for abdomen, thorax, head. */
export const BODY: ReadonlyArray<readonly [Vec3, Vec3, number]> = [
  [[0.019, 0.185, 0.021], [0, -0.2, 0.022], 0.6],
  [[0.029, 0.072, 0.03], [0, 0.03, 0.028], 0.7],
  [[0.021, 0.021, 0.021], [0, 0.122, 0.034], 0.78],
];
export const HINGE = 0.022;
export type AnatomyPart =
  | { name: string; part: WingKind; u: number; v: number }
  | { name: string; part: "body"; p: Vec3 };
export const ANATOMY: readonly AnatomyPart[] = [
  { name: "apex", part: "fore", u: 0.93, v: -0.56 }, { name: "costa", part: "fore", u: 0.46, v: -0.50 },
  { name: "discal cell", part: "fore", u: 0.30, v: -0.22 }, { name: "ocellus", part: "hind", u: 0.47, v: 0.40 },
  { name: "tail", part: "hind", u: 0.46, v: 0.80 }, { name: "tornus", part: "hind", u: 0.30, v: 0.56 },
  { name: "thorax", part: "body", p: [0, 0.03, 0.05] }, { name: "abdomen", part: "body", p: [0, -0.28, 0.03] },
];

/** Random calls one paintWing makes (36 underside speckles × 6). */
export const PAINT_RAND_CALLS = 36 * 6;

const at = <T>(a: readonly T[], i: number): T => a[i]!;

function splinePath(ctx: CanvasRenderingContext2D, pts: readonly Pt[]) {
  const n = pts.length;
  ctx.beginPath();
  ctx.moveTo(at(pts, 0)[0], at(pts, 0)[1]);
  for (let i = 0; i < n; i++) {
    const p0 = at(pts, (i - 1 + n) % n), p1 = at(pts, i), p2 = at(pts, (i + 1) % n), p3 = at(pts, (i + 2) % n);
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  ctx.closePath();
}

export function densify(pts: readonly Pt[], k = 10): Pt[] {
  const n = pts.length, out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = at(pts, (i - 1 + n) % n), p1 = at(pts, i), p2 = at(pts, (i + 1) % n), p3 = at(pts, (i + 2) % n);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6] as const, c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6] as const;
    for (let j = 0; j < k; j++) {
      const s = j / k, m = 1 - s;
      const f = (q: 0 | 1) => m * m * m * p1[q] + 3 * m * m * s * c1[q] + 3 * m * s * s * c2[q] + s * s * s * p2[q];
      out.push([f(0), f(1)]);
    }
  }
  return out;
}

export function inPoly(poly: readonly Pt[], x: number, y: number) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = at(poly, i), [xj, yj] = at(poly, j);
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

function innerContour(ctx: CanvasRenderingContext2D, pts: readonly Pt[], origin: Pt, k: number, style: string) {
  ctx.save(); ctx.translate(origin[0], origin[1]); ctx.scale(k, k); ctx.translate(-origin[0], -origin[1]); splinePath(ctx, pts); ctx.restore();
  ctx.strokeStyle = style; ctx.lineWidth = 0.012; ctx.stroke();
}

/** Paints one wing's pattern texture. R = upper-side tone, G = scale colour (1.0 marks the eyespot), B = underside tone, A = coverage. */
export function paintWing(kind: WingKind, rand: () => number, N = 512): ImageData {
  const W = WING[kind], outline = kind === "fore" ? FORE : HIND;
  const mk = (): [HTMLCanvasElement, CanvasRenderingContext2D] => {
    const c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d")!;
    x.setTransform(N / W.umax, 0, 0, N / (W.v1 - W.v0), 0, (-W.v0 * N) / (W.v1 - W.v0)); return [c, x];
  };
  const [cu, u] = mk(), [cd, d] = mk();
  const C = (tone: number, sat = 0) => `rgb(${Math.round(clamp(tone, 0, 1) * 255)},${Math.round(clamp(sat, 0, 1) * 255)},0)`;
  // ---- upper side
  splinePath(u, outline); u.save(); u.clip();
  const base: Pt = kind === "fore" ? [0.04, -0.04] : [0.04, 0.04];
  const g = u.createRadialGradient(base[0], base[1], 0, base[0], base[1], kind === "fore" ? 1.0 : 0.85);
  g.addColorStop(0, C(0.9, 0.30)); g.addColorStop(0.5, C(0.56, 0.82)); g.addColorStop(1, C(0.28, 0.9));
  u.fillStyle = g; u.fillRect(-0.2, -1, 1.4, 2.2);
  if (kind === "fore") { u.fillStyle = C(0.66, 0.55); u.beginPath(); u.moveTo(0.06, -0.06); u.lineTo(0.40, -0.35); u.lineTo(0.47, -0.21); u.lineTo(0.09, -0.02); u.closePath(); u.fill(); }
  u.lineJoin = "round"; u.strokeStyle = C(0.05, 0.25); u.lineWidth = kind === "fore" ? 0.17 : 0.16; splinePath(u, outline); u.stroke();
  innerContour(u, outline, base, kind === "fore" ? 0.86 : 0.84, C(0.78, 0.4));
  if (kind === "fore") { u.strokeStyle = C(0.96, 0.9); u.lineWidth = 0.05; u.lineCap = "round"; u.beginPath(); u.moveTo(0.60, -0.55); u.lineTo(0.79, -0.40); u.stroke(); u.lineCap = "butt"; }
  u.strokeStyle = C(0.05, 0.15); u.lineWidth = 0.014;
  for (const [x, y] of kind === "fore" ? FORE_VEINS : HIND_VEINS) { u.beginPath(); u.moveTo(base[0], base[1]); u.quadraticCurveTo(x * 0.5, y * (kind === "fore" ? 0.62 : 0.45) + (kind === "fore" ? -0.02 : 0.04), x, y); u.stroke(); }
  for (const [x, y] of kind === "fore" ? FORE_SPOTS : HIND_SPOTS) { u.fillStyle = C(0.94, 0.1); u.beginPath(); u.arc(x, y, 0.018, 0, 7); u.fill(); }
  if (kind === "hind") {
    const ex = 0.47, ey = 0.40;
    u.fillStyle = C(0.06, 0.2); u.beginPath(); u.arc(ex, ey, 0.098, 0, 7); u.fill();
    u.fillStyle = C(0.97, 1); u.beginPath(); u.arc(ex, ey, 0.08, 0, 7); u.fill();
    u.fillStyle = C(0.34, 1); u.beginPath(); u.arc(ex, ey, 0.052, 0, 7); u.fill();
    u.fillStyle = C(1, 0); u.beginPath(); u.arc(ex - 0.013, ey - 0.013, 0.016, 0, 7); u.fill();
  }
  u.restore();
  // ---- underside: what you see at rest. Soft wine-to-coral, a postmedian line, pale crescents, a ringed eyespot
  splinePath(d, outline); d.save(); d.clip();
  const gd = d.createRadialGradient(base[0], base[1], 0, base[0], base[1], kind === "fore" ? 1 : 0.85);
  gd.addColorStop(0, C(0.62)); gd.addColorStop(0.55, C(0.46)); gd.addColorStop(1, C(0.3));
  d.fillStyle = gd; d.fillRect(-0.2, -1, 1.4, 2.2);
  for (let i = 0; i < 36; i++) {
    d.fillStyle = C(0.3 + rand() * 0.25); d.globalAlpha = 0.3; d.beginPath();
    // Argument order as in the prototype: x, y, rx, ry, rotation draw from the stream in turn.
    const ex = rand() * W.umax, ey = W.v0 + rand() * (W.v1 - W.v0), rx = 0.02 + rand() * 0.04, ry = 0.008 + rand() * 0.016, rot = rand() * 3;
    d.ellipse(ex, ey, rx, ry, rot, 0, 7); d.fill();
  }
  d.globalAlpha = 1;
  innerContour(d, outline, base, 0.64, C(0.82)); innerContour(d, outline, base, 0.87, C(0.7));
  d.strokeStyle = C(0.24); d.lineWidth = 0.009;
  for (const [x, y] of kind === "fore" ? FORE_VEINS : HIND_VEINS) { d.beginPath(); d.moveTo(base[0], base[1]); d.quadraticCurveTo(x * 0.5, y * 0.55, x, y); d.stroke(); }
  outline.forEach(([x, y], i) => {
    if (i < 2 || i > outline.length - 2) return;
    const cx = base[0] + (x - base[0]) * 0.93, cy = base[1] + (y - base[1]) * 0.93;
    d.fillStyle = C(0.95); d.beginPath(); d.arc(cx, cy, 0.013, 0, 7); d.fill();
  });
  const eye = kind === "hind" ? [0.47, 0.40, 0.062] as const : [0.80, -0.48, 0.04] as const;
  d.fillStyle = C(0.18); d.beginPath(); d.arc(eye[0], eye[1], eye[2] * 1.15, 0, 7); d.fill();
  d.fillStyle = C(0.9); d.beginPath(); d.arc(eye[0], eye[1], eye[2], 0, 7); d.fill();
  d.fillStyle = C(0.22); d.beginPath(); d.arc(eye[0], eye[1], eye[2] * 0.62, 0, 7); d.fill();
  d.fillStyle = C(1); d.beginPath(); d.arc(eye[0] - eye[2] * 0.2, eye[1] - eye[2] * 0.2, eye[2] * 0.2, 0, 7); d.fill();
  d.strokeStyle = C(0.16); d.lineWidth = 0.1; splinePath(d, outline); d.stroke();
  d.restore();
  // ---- pack
  const iu = cu.getContext("2d")!.getImageData(0, 0, N, N), id = cd.getContext("2d")!.getImageData(0, 0, N, N);
  const out = new ImageData(N, N);
  for (let i = 0; i < N * N * 4; i += 4) { out.data[i] = iu.data[i]!; out.data[i + 1] = iu.data[i + 1]!; out.data[i + 2] = id.data[i]!; out.data[i + 3] = iu.data[i + 3]!; }
  return out;
}
