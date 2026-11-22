/*
  The bay and the web, ported from experiments/creatures/spider/index.html (buildWeb, WebSim).
  1 unit = 1.5 m on the drawing. World: x right, y away from the viewer, z up. The web hangs in
  the plane y = 0.
*/
import { clamp, prng, wrapAngle, type Vec2, type Vec3 } from "../engine/math";

export const BAY = { col: 1.35, colHalf: 0.07, underside: 1.9, beamTop: 2.04 };

export type SegType = "moor" | "frame" | "hub" | "spiral" | "radius" | "stab";
/** Radii and hub are strong frame silk; the sticky capture spiral is what tears. */
export const BREAKABLE: ReadonlySet<SegType> = new Set<SegType>(["spiral", "stab"]);

export type WebNode = { x: number; z: number; fixed: boolean };
export type Seg = { a: number; b: number; type: SegType; built: number; from: number; fade: number; snap: number };
export type Radius = { a: number; d: Vec2; L: number; end: number; nodes: Array<[number, number]>; segs: number[] };
export type Web = {
  nodes: WebNode[];
  segs: Seg[];
  radii: Radius[];
  rings: number[][];
  hub: number;
  H: Vec2;
  anchors: number[];
  spiral: number[];
  spiralSegs: number[];
  stabGroups: number[][];
};

/** The creature's own clock (seconds of simulated time), shared by the web and the spider. */
export type Clock = { t: number };

export function buildWeb(seed: number): Web {
  const r = prng(seed);
  const nodes: WebNode[] = [];
  const segs: Seg[] = [];
  const node = (x: number, z: number, fixed = false) => (nodes.push({ x, z, fixed }), nodes.length - 1);
  const seg = (a: number, b: number, type: SegType) => (segs.push({ a, b, type, built: 1, from: a, fade: 0, snap: 0 }), segs.length - 1);
  const H: Vec2 = [0.06, 1.04];
  const FR: Vec2[] = [[-1.0, 1.66], [0.05, 1.76], [1.0, 1.64], [1.12, 0.72], [0.5, 0.16], [-0.6, 0.2], [-1.1, 0.9]];
  const ANCH: Vec2[][] = [[[-1.28, 1.72], [-0.85, 1.9]], [[-0.2, 1.9], [0.32, 1.9]], [[0.85, 1.9], [1.28, 1.6]], [[1.28, 0.9], [1.28, 0.55]], [[0.62, 0], [0.3, 0]], [[-0.5, 0]], [[-1.28, 1.05], [-1.28, 0.7]]];
  const f = FR.map(([x, z]) => node(x, z));
  const anchors: number[] = [];
  FR.forEach((_, i) => ANCH[i]!.forEach(([x, z]) => { const a = node(x, z, true); anchors.push(a); seg(a, f[i]!, "moor"); }));
  const hub = node(H[0], H[1]);
  const N = 30, radii: Radius[] = [], onEdge: Array<Array<[number, number]>> = FR.map(() => []);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 2 * Math.PI + (r() - 0.5) * 0.08, d: Vec2 = [Math.cos(a), Math.sin(a)];
    let best = Infinity, edge = -1, par = 0;
    for (let j = 0; j < FR.length; j++) {
      const p = FR[j]!, q = FR[(j + 1) % FR.length]!, e = [q[0] - p[0], q[1] - p[1]] as Vec2;
      const den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-9) continue;
      const w = [p[0] - H[0], p[1] - H[1]] as Vec2, t = (w[0] * e[1] - w[1] * e[0]) / den, u = (w[0] * d[1] - w[1] * d[0]) / den;
      if (t > 0 && u >= 0 && u <= 1 && t < best) { best = t; edge = j; par = u; }
    }
    const end = node(H[0] + d[0] * best, H[1] + d[1] * best); onEdge[edge]!.push([par, end]);
    radii.push({ a, d, L: best, end, nodes: [], segs: [] });
  }
  FR.forEach((_, j) => {
    const chain = [f[j]!, ...onEdge[j]!.sort((x, y) => x[0] - y[0]).map((e) => e[1]), f[(j + 1) % FR.length]!];
    for (let k = 0; k < chain.length - 1; k++) seg(chain[k]!, chain[k + 1]!, "frame");
  });
  // hub mesh
  const ring = [0.03, 0.055, 0.08].map((rr) => radii.map((R) => { const n = node(H[0] + R.d[0] * rr, H[1] + R.d[1] * rr); R.nodes.push([rr, n]); return n; }));
  const rings = ring.map((rn) => rn.map((n, i) => seg(n, rn[(i + 1) % N]!, "hub")));
  // capture spiral: one continuous thread from the outside in
  const spiral: number[] = [];
  for (let s = 0; ; s++) {
    const fr = 0.93 - (s * 0.072) / N; if (fr < 0.26) break; const R = radii[s % N]!, rr = fr * R.L;
    const n = node(H[0] + R.d[0] * rr, H[1] + R.d[1] * rr); R.nodes.push([rr, n]); spiral.push(n);
  }
  const spiralSegs: number[] = []; for (let s = 0; s < spiral.length - 1; s++) spiralSegs.push(seg(spiral[s]!, spiral[s + 1]!, "spiral"));
  radii.forEach((R) => {
    R.nodes.sort((x, y) => x[0] - y[0]); const chain = [hub, ...R.nodes.map((e) => e[1]), R.end];
    R.segs = []; for (let k = 0; k < chain.length - 1; k++) R.segs.push(seg(chain[k]!, chain[k + 1]!, "radius"));
  });
  // stabilimentum: the garden spider's zigzag band, between the radii either side of straight down (long) and up (short)
  const stabGroups: number[][] = [];
  for (const [ang, levels] of [[-Math.PI / 2, 7], [Math.PI / 2, 4]] as const) {
    const order = radii.map((R, i) => [Math.abs(wrapAngle(R.a - ang)), i] as const).sort((x, y) => x[0] - y[0]);
    const pick = (R: Radius) => R.nodes.filter((e) => e[0] >= 0.079).slice(0, levels).map((e) => e[1]);
    const A = pick(radii[order[0]![1]]!), B = pick(radii[order[1]![1]]!), zz: number[] = [];
    for (let k = 0; k < Math.min(A.length, B.length); k++) zz.push(A[k]!, B[k]!);
    const g: number[] = []; for (let k = 0; k < zz.length - 1; k++) g.push(seg(zz[k]!, zz[k + 1]!, "stab")); stabGroups.push(g);
  }
  return { nodes, segs, radii, rings, hub, H, anchors, spiral, spiralSegs, stabGroups };
}

type Pt = { x: number; y: number };

export class WebSim {
  readonly w: Web;
  readonly d: Float32Array;
  readonly v: Float32Array;
  readonly proj: Float32Array;
  readonly load: Float32Array;
  lastBreak = -99;
  energy = 0;
  private clock: Clock;
  constructor(web: Web, clock: Clock) {
    this.w = web; this.clock = clock; const n = web.nodes.length;
    this.d = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.proj = new Float32Array(n * 2);
    this.load = new Float32Array(n * 3);
  }
  pos(i: number): Vec3 { const nd = this.w.nodes[i]!, j = i * 3; return [nd.x + this.d[j]!, this.d[j + 1]!, nd.z + this.d[j + 2]!]; }
  rest(i: number): Vec2 { const nd = this.w.nodes[i]!; return [nd.x, nd.z]; }
  step(dt: number) {
    const { nodes, segs } = this.w, d = this.d, v = this.v, K = 520, K0 = 10, C = 3.2;
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let s = 0; s < n; s++) {
      for (const sg of segs) {
        if (sg.built < 1 || sg.fade > 0) continue; const a = sg.a * 3, b = sg.b * 3;
        for (let c = 0; c < 3; c++) { const f = K * (d[b + c]! - d[a + c]!) * h; v[a + c]! += f; v[b + c]! -= f; }
      }
      for (let i = 0; i < nodes.length; i++) {
        const j = i * 3; if (nodes[i]!.fixed) { v[j] = v[j + 1] = v[j + 2] = 0; continue; }
        for (let c = 0; c < 3; c++) { v[j + c]! += (this.load[j + c]! - K0 * d[j + c]! - C * v[j + c]!) * h; d[j + c]! += v[j + c]! * h; }
      }
    }
    let e = 0; for (let i = 0; i < v.length; i++) { const x = Math.abs(v[i]!); if (x > e) e = x; } this.energy = e;
  }
  kick(i: number, vec: readonly number[]) { if (this.w.nodes[i]!.fixed) return; const j = i * 3; this.v[j]! += vec[0]!; this.v[j + 1]! += vec[1]!; this.v[j + 2]! += vec[2]!; }
  /** A stroke across the silk: nodes near it ring; returns the strongest touch. */
  pluck(q: Pt, p: Pt, speed: number): { node: number; mag: number } | null {
    const mag0 = Math.min(1, speed / 1400) * 1.5; if (mag0 < 0.03) return null;
    const R = 16, sx = p.x - q.x, sy = p.y - q.y, L2 = sx * sx + sy * sy || 1, L = Math.sqrt(L2), dir = [sx / L, 0, -sy / L] as const;
    let best: { i: number; m: number } | null = null, tot = 0; const pr = this.proj;
    for (let i = 0; i < this.w.nodes.length; i++) {
      if (this.w.nodes[i]!.fixed) continue;
      const px = pr[2 * i]!, py = pr[2 * i + 1]!, k = clamp(((px - q.x) * sx + (py - q.y) * sy) / L2, 0, 1), dist = Math.hypot(q.x + sx * k - px, q.y + sy * k - py);
      if (dist >= R) continue; const m = mag0 * (1 - dist / R);
      this.kick(i, [dir[0] * m, m * 0.7, dir[2] * m]); tot += m; if (!best || m > best.m) best = { i, m };
    }
    return best && { node: best.i, mag: tot };
  }
  /** A fast stroke snaps the threads it crosses. */
  cut(q: Pt, p: Pt) {
    const pr = this.proj, cross = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    let n = 0;
    for (const sg of this.w.segs) {
      if (!BREAKABLE.has(sg.type) || sg.built < 1 || sg.fade > 0) continue;
      const ax = pr[2 * sg.a]!, ay = pr[2 * sg.a + 1]!, bx = pr[2 * sg.b]!, by = pr[2 * sg.b + 1]!;
      if (cross(q.x, q.y, p.x, p.y, ax, ay) * cross(q.x, q.y, p.x, p.y, bx, by) < 0 && cross(ax, ay, bx, by, q.x, q.y) * cross(ax, ay, bx, by, p.x, p.y) < 0) {
        sg.built = 0; sg.snap = 1; n++; this.kick(sg.a, [0, 1.2, 0]); this.kick(sg.b, [0, -1.2, 0]); if (n > 16) break;
      }
    }
    if (n) this.lastBreak = this.clock.t;
    return n;
  }
  integrity() { let a = 0, t = 0; for (const s of this.w.segs) if (BREAKABLE.has(s.type)) { t++; if (s.built >= 1 && s.fade === 0) a++; } return a / t; }
  silk() {
    let L = 0;
    for (const s of this.w.segs) if (s.built > 0) { const A = this.w.nodes[s.a]!, B = this.w.nodes[s.b]!; L += Math.hypot(A.x - B.x, A.z - B.z) * s.built * (1 - s.fade); }
    return L * 1.5;
  }
}
