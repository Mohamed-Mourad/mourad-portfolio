/*
  The clearing, ported from experiments/creatures/worlds/butterfly/index.html: the flowers, the
  fallen branch with its leafy shoot, the broad-leaved plant and the fern, their geometry (tubes,
  leaf, grass sward) and the per-frame scene items. 1 unit = the butterfly's forewing (about
  4 cm); x right, y away from you, z up; the forest floor is z = 0.
  Card mode adds overscan (06, section 1): the floor and the sward reach EXT, past anything the
  card's camera can see; the prototype's own blades are generated first, unchanged.
*/
import { DEG, Spring, clamp, lerp, sstep, v3, type Mat4, type Vec3 } from "../engine/math";

export const WORLD = { x: 3.3, y0: -1.2, y1: 1.6 };
/** The card's floor (overscan): the camera sees at most x ±6.8 at the back and y −1.5 at the front. */
export const EXT = { x: 9, y0: -2.9, y1: 1.6 };
export const FLY = { x: 3.0, y: 1.2, z: 1.65 };
export const REST_Z = 0.07;
export const BS = 1.0;
export const LIFT = REST_Z * BS;
export const UP: Vec3 = [0, 0, 1];
/** Leaves turn their faces up toward the light and toward you. */
const FACE = v3.norm([0, -0.75, 1]);

export type Rand = () => number;
export const d2 = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);
export const bez2 = (a: readonly number[], b: readonly number[], c: readonly number[], s: number): Vec3 => {
  const f = (k: number) => (1 - s) * (1 - s) * a[k]! + 2 * (1 - s) * s * b[k]! + s * s * c[k]!;
  return [f(0), f(1), f(2)];
};
/** A model matrix from a centre and two axes (x, y); z completes the frame. */
export function frame(c: readonly number[], xi: readonly number[], yi: readonly number[]): Mat4 {
  const y = v3.norm(yi);
  const x = v3.norm(v3.sub(xi, v3.scale(y, v3.dot(xi, y))));
  const z = v3.cross(x, y);
  return new Float32Array([x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, c[0]!, c[1]!, c[2]!, 1]);
}

export type FlowerKind = "daisy" | "cone" | "umbel";
const FLOWER_NAME: Record<FlowerKind, string> = { daisy: "Leucanthemum", cone: "Echinacea", umbel: "Lantana" };

export class Flower {
  base: Vec3;
  ph: number;
  grow: Spring;
  open = new Spring(0.7, 1.2, 1);
  dip = new Spring(0, 7, 0.5);
  nectar: number;
  name: string;
  fresh = false;
  constructor(
    rand: Rand,
    x: number,
    y: number,
    public h: number,
    public r: number,
    public kind: FlowerKind,
    public lean: number,
    grown = 1,
  ) {
    this.base = [x, y, 0];
    this.ph = rand() * 6.28;
    this.grow = new Spring(grown, 1.4, 1);
    this.grow.set(1);
    this.nectar = 0.6 + rand() * 0.4;
    this.name = FLOWER_NAME[kind];
  }
  /** The bloom: where the stem ends. */
  top(t: number): Vec3 {
    const g = this.grow.x, sw = 0.035 * this.h * Math.sin(t * 0.7 + this.ph) + 0.015 * this.h * Math.sin(t * 1.9 + this.ph * 2);
    return [this.base[0] + (this.lean * this.h + sw) * g, this.base[1] + 0.02 * Math.sin(t * 0.6 + this.ph), this.h * g - this.dip.x * 0.06];
  }
  /** Where a butterfly stands on it. */
  surfaceAt(t: number): Vec3 {
    const T = this.top(t), up = this.kind === "cone" ? this.r * 0.36 : this.kind === "umbel" ? this.r * 0.52 : this.r * 0.12;
    return [T[0], T[1], T[2] + up * this.grow.x];
  }
  perchAt(t: number): Vec3 {
    const s = this.surfaceAt(t);
    return [s[0], s[1], s[2] + LIFT];
  }
  step(dt: number, sun: number, R: boolean) {
    this.open.set(clamp(0.55 + 0.45 * sun, 0, 1));
    this.nectar = Math.min(1, this.nectar + dt / 26);
    for (const s of [this.grow, this.open, this.dip]) if (R) s.snap(); else s.step(dt);
  }
}

export type PerchKind = "flower" | "leaf" | "log" | "finger";
export type Perch = {
  kind: PerchKind;
  name: string;
  pos: Vec3;
  ref?: Flower;
  key?: string;
};

type Limb = { pts: Vec3[]; rad: number[] };
type Leaf = { base: Vec3; dir: Vec3; len: number; ph: number; perch?: boolean };
export type Branch = { tubes: Limb[]; leaves: Leaf[]; bask: Leaf; rest: Vec3 };

// ---------------------------------------------------------------- natural forms
/** A limb that grows by small kinks: a centre line and a radius at each step. */
function limb(wr: Rand, start: Vec3, dir: Vec3, len: number, r0: number, r1: number, kink = 0.08, lift = 0, step = 0.05): Limb {
  const wrs = () => wr() * 2 - 1;
  const n = Math.max(3, Math.ceil(len / step)), pts: Vec3[] = [[...start]], rad = [r0];
  let d = v3.norm(dir), p: Vec3 = [...start];
  for (let i = 1; i <= n; i++) {
    // argument order as in the prototype: x, y, z kinks draw from the stream in turn
    const kx = wrs() * kink, ky = wrs() * kink, kz = wrs() * kink * 0.6 + lift;
    d = v3.norm(v3.add(d, [kx, ky, kz]));
    p = v3.add(p, v3.scale(d, len / n));
    pts.push(p);
    const s = i / n;
    rad.push(lerp(r0, r1, Math.pow(s, 0.8)) * (1 + 0.06 * wrs()));
  }
  return { pts, rad };
}
const along = (L: Limb, s: number) => {
  const n = L.pts.length - 1, f = s * n, i = Math.min(n - 1, Math.floor(f)), k = f - i;
  const a = L.pts[i]!, b = L.pts[i + 1]!;
  return { p: v3.lerp(a, b, k), r: lerp(L.rad[i]!, L.rad[i + 1]!, k), d: v3.norm(v3.sub(b, a)) };
};

export function buildBranch(wr: Rand): Branch {
  const wrs = () => wr() * 2 - 1;
  const tubes: Limb[] = [], leaves: Leaf[] = [];
  // the fallen branch, lying on the floor: it tapers, wanders a little and ends in a broken stump
  const main = limb(wr, [-3.6, 1.32, 0], [1, -0.1, 0], 2.75, 0.2, 0.085, 0.05, 0, 0.06);
  main.pts.forEach((p, i) => { p[2] = main.rad[i]! * 0.82 + 0.015 * Math.sin(i * 0.9); });
  tubes.push(main);
  // two broken side limbs
  for (const [s, dir, len, r] of [[0.3, [0.25, 0.5, 0.85], 0.32, 0.065], [0.62, [0.5, -0.55, 0.45], 0.24, 0.05]] as const) {
    const a = along(main, s);
    tubes.push(limb(wr, v3.add(a.p, v3.scale(v3.norm(dir), a.r * 0.6)), [...dir], len, r, r * 0.7, 0.06));
  }
  // a young shoot that rises from it into the light, forks twice and carries its leaves
  const a = along(main, 0.8), shoot = limb(wr, v3.add(a.p, [0, 0, a.r * 0.7]), [0.12, -0.12, 1], 1.3, 0.045, 0.011, 0.13, 0.015, 0.05);
  tubes.push(shoot);
  const twigs = [shoot];
  for (const [s, dir, len] of [[0.42, [0.9, -0.2, 0.75], 0.55], [0.64, [-0.8, -0.3, 0.8], 0.45], [0.82, [0.5, 0.4, 0.9], 0.3]] as const) {
    const b = along(shoot, s);
    const t = limb(wr, b.p, v3.norm(v3.add(v3.scale(b.d, 0.5), dir)), len, b.r * 0.62, 0.006, 0.16, 0.02, 0.045);
    tubes.push(t);
    twigs.push(t);
  }
  // leaves alternate along the twigs, larger toward the light, a small cluster at each tip
  for (const T of twigs) {
    const start = T === shoot ? 0.32 : 0.25;
    let side = 1;
    for (let s = start; s <= 1.001; s += T === shoot ? 0.085 : 0.16) {
      const b = along(T, Math.min(1, s)), out = v3.norm(v3.cross(b.d, [0.3, -1, 0.2])), sd = v3.scale(out, side);
      side = -side;
      const dir = v3.norm(v3.add(v3.add(v3.scale(b.d, 0.45), v3.scale(sd, 0.85)), [0, -0.25, 0.25 + 0.2 * wr()])), len = (0.17 + 0.09 * s + 0.03 * wr()) * (T === shoot ? 1 : 0.85);
      leaves.push({ base: v3.add(b.p, v3.scale(dir, 0.02)), dir, len, ph: wr() * 6.28 });
    }
    const e = along(T, 1);
    for (let k = 0; k < 2; k++) {
      const jx = wrs() * 0.7, jy = wrs() * 0.4 - 0.2;
      const dir = v3.norm(v3.add(e.d, [jx, jy, 0.2]));
      leaves.push({ base: e.p, dir, len: 0.13 + 0.04 * wr(), ph: wr() * 6.28 });
    }
  }
  // where it basks: the broadest, most upward-facing leaf high on the shoot
  let best = leaves[0]!, bs = -9;
  for (const L of leaves) {
    const up = L.dir[2] < 0.55 ? L.base[2] + L.len * 2 - Math.abs(L.dir[2]) : -9;
    if (up > bs) { bs = up; best = L; }
  }
  best.len = 0.27;
  best.dir = v3.norm([best.dir[0], best.dir[1] - 0.15, 0.12]);
  best.perch = true;
  const r = along(main, 0.45);
  return { tubes, leaves, bask: best, rest: v3.add(r.p, [0, 0, r.r * 0.95]) };
}

/** Random draws one buildBranch makes (the card skips the stage's, as the prototype's shared stream did). */
export function branchDraws(): number {
  let n = 0;
  buildBranch(() => { n += 1; return 0.5; });
  return n;
}

export type Geometry = { P: number[]; N: number[]; U: number[]; I: number[] | null };

/** Tube geometry along each limb: rings carried by parallel transport, a flat cap where it ends. */
export function tubeGeometry(tubes: Limb[]): Geometry {
  const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], M = 10;
  for (const T of tubes) {
    const n = T.pts.length, base = P.length / 3;
    let nrm: Vec3 | null = null, len = 0;
    const dirAt = (i: number) => v3.norm(v3.sub(T.pts[Math.min(n - 1, i + 1)]!, T.pts[Math.max(0, i - 1)]!));
    for (let i = 0; i < n; i++) {
      const d = dirAt(i);
      nrm ??= v3.norm(v3.cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
      nrm = v3.norm(v3.sub(nrm, v3.scale(d, v3.dot(nrm, d))));
      const bin = v3.cross(d, nrm);
      if (i) len += v3.len(v3.sub(T.pts[i]!, T.pts[i - 1]!));
      for (let j = 0; j <= M; j++) {
        const a = (j / M) * 2 * Math.PI, w = 1 + 0.05 * Math.sin(a * 3 + i * 0.7), o = v3.add(v3.scale(nrm, Math.cos(a) * w), v3.scale(bin, Math.sin(a) * w));
        P.push(...v3.add(T.pts[i]!, v3.scale(o, T.rad[i]!)));
        N.push(...o);
        U.push(j / M, (len * 3) / (T.rad[0]! * 6 + 0.2));
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < M; j++) { const a = base + i * (M + 1) + j; I.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2); }
    for (const [i, sgn] of [[0, -1], [n - 1, 1]] as const) {
      const c = P.length / 3, d = dirAt(i);
      P.push(...T.pts[i]!);
      N.push(...v3.scale(d, sgn));
      U.push(0.5, 0);
      for (let j = 0; j < M; j++) { const r0 = base + i * (M + 1) + j; I.push(c, r0, r0 + 1); }
    }
  }
  return { P, N, U, I };
}

/** One leaf: a pointed oval, cupped along the midrib and arching toward the tip (length 1 along +y). */
export function leafGeometry(): Geometry {
  const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], R = 10, C = 6;
  for (let r = 0; r <= R; r++) {
    const y = r / R, w = 0.36 * Math.pow(Math.sin(Math.PI * Math.min(1, y * 1.02)), 0.75) * (1 - 0.25 * y);
    for (let c = 0; c <= C; c++) {
      const x = ((c / C) * 2 - 1) * w, z = ((0.5 * x * x) / Math.max(w, 0.05)) * 0.35 - 0.12 * y * y;
      P.push(x, y, z);
      const dzx = (x / Math.max(w, 0.05)) * 0.35, dzy = -0.24 * y;
      N.push(...v3.norm([-dzx, -dzy, 1]));
      U.push(c / C, y);
    }
  }
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const a = r * (C + 1) + c; I.push(a, a + C + 1, a + 1, a + 1, a + C + 1, a + C + 2); }
  return { P, N, U, I };
}

/** One blade into the arrays; uv = (blade's own random, height along it). */
function blade(G: Geometry, wr: Rand, x: number, y: number) {
  const edge = Math.max(sstep(1.9, 3.2, Math.abs(x)), sstep(0.6, 1.5, y), sstep(-0.7, -1.15, y));
  const h0 = 0.08 + 0.14 * wr(), h = h0 * (1 + 1.8 * edge * (0.6 + 0.4 * wr())), wd = 0.022 + 0.02 * wr(), a = wr() * 6.283, lean = (0.2 + 0.5 * wr()) * h, rnd = wr();
  const dir = [Math.cos(a), Math.sin(a), 0], side = [-Math.sin(a), Math.cos(a), 0], nr = v3.norm([dir[0]! * 0.4, dir[1]! * 0.4 - 0.5, 1]);
  const pt = (s: number): Vec3 => [x + dir[0]! * lean * s * s, y + dir[1]! * lean * s * s, h * s * (1 - 0.15 * s)];
  const seg = [0, 0.35, 0.7, 1];
  let prevL: Vec3 | null = null, prevR: Vec3 | null = null;
  for (let i = 0; i < seg.length; i++) {
    const s = seg[i]!, c = pt(s), ww = wd * (1 - s) * 0.5, L = v3.add(c, v3.scale(side, -ww)), Rr = v3.add(c, v3.scale(side, ww));
    if (prevL && prevR) {
      const s0 = seg[i - 1]!;
      for (const [p, v] of [[prevL, s0], [prevR, s0], [L, s], [prevR, s0], [Rr, s], [L, s]] as const) { G.P.push(...p); G.N.push(...nr); G.U.push(rnd, v); }
    }
    prevL = L;
    prevR = Rr;
  }
}

/** The sward: short in the clearing and taller toward its edges (the prototype's, blade for blade). */
export function grassGeometry(n: number, wr: Rand, ext?: { n: number; rand: Rand }): Geometry {
  const G: Geometry = { P: [], N: [], U: [], I: null };
  for (let k = 0; k < n; k++) {
    const x = (wr() * 2 - 1) * (WORLD.x - 0.05), y = lerp(WORLD.y0 + 0.05, WORLD.y1 - 0.05, wr());
    blade(G, wr, x, y);
  }
  // Card overscan: the same sward continues over the extended floor, outside the prototype's rectangle.
  if (ext) {
    let placed = 0;
    while (placed < ext.n) {
      const x = (ext.rand() * 2 - 1) * (EXT.x - 0.05), y = lerp(EXT.y0 + 0.05, EXT.y1 - 0.05, ext.rand());
      if (Math.abs(x) < WORLD.x - 0.05 && y > WORLD.y0 + 0.05) continue;
      blade(G, ext.rand, x, y);
      placed += 1;
    }
  }
  return G;
}

// ---------------------------------------------------------------- the world
export class World {
  flowers: Flower[];
  branch: Branch;
  leafPlant = { base: [1.0, 1.05, 0] as Vec3, leaves: [[0.28, 0.6, 0.25], [0.42, -2.2, 0.15], [0.54, 2.0, 0.05]] as const };
  fern = { base: [2.75, 1.15, 0] as Vec3 };
  t = 0;
  /** Card: the flower at the card's centre (x = 0, where the camera centres), home on a stop. */
  centre: Flower | null = null;
  /**
   * `bloom` scales every bloom's radius (card: the flowers must read as flowers at the band's scale,
   * still smaller than the butterfly). `centre` adds the centre flower (card).
   */
  constructor(private rand: Rand, wr: Rand, bloom = 1, centre = false) {
    this.flowers = ([[-2.0, 0.25, 0.8, 0.17, "daisy", 0.1], [-0.5, 0.75, 1.15, 0.19, "cone", -0.06], [0.55, -0.2, 0.55, 0.15, "daisy", -0.12], [1.7, 0.5, 0.95, 0.16, "umbel", 0.08], [2.5, -0.4, 0.45, 0.13, "daisy", 0.15]] as const).map(
      ([x, y, h, r, kind, lean]) => new Flower(rand, x, y, h, r * bloom, kind, lean),
    );
    this.branch = buildBranch(wr);
    if (centre) {
      this.centre = new Flower(rand, 0, 0.05, 0.62, 0.15 * bloom, "daisy", 0);
      this.flowers.push(this.centre);
    }
  }
  /** Places to land: every flower (to feed), the sunlit twig leaf and the broad leaf (to bask), the log (to rest). */
  perches(): Perch[] {
    const t = this.t;
    const out: Perch[] = this.flowers.filter((f) => f.grow.x > 0.85).map((f) => ({ kind: "flower", ref: f, name: f.name, pos: f.perchAt(t) }));
    out.push({ kind: "leaf", name: "leafy shoot", pos: this.baskAt(), key: "twig" });
    const bl = this.plantLeaf(0);
    out.push({ kind: "leaf", name: "broad leaf", pos: v3.add(bl.c, [0, 0, 0.014 + LIFT]), key: "leafplant" });
    out.push({ kind: "log", name: "fallen branch", pos: v3.add(this.branch.rest, [0, 0, LIFT]), key: "log" });
    return out;
  }
  refresh(p: Perch) {
    if (p.kind === "flower" && p.ref) p.pos = p.ref.perchAt(this.t);
    else if (p.key === "twig") p.pos = this.baskAt();
    else if (p.key === "leafplant") p.pos = v3.add(this.plantLeaf(0).c, [0, 0, 0.014 + LIFT]);
    return p;
  }
  /** The bask leaf, gently fluttering. */
  leafDir(L: Leaf): Vec3 {
    const k = Math.sin(this.t * 1.7 + L.ph) * 0.05 + Math.sin(this.t * 0.6 + L.ph * 2) * 0.03;
    return v3.norm(v3.add(L.dir, [k, 0, k * 0.6]));
  }
  baskAt(): Vec3 {
    const L = this.branch.bask, d = this.leafDir(L);
    return v3.add(L.base, [d[0] * L.len * 0.5, d[1] * L.len * 0.5, d[2] * L.len * 0.5 + 0.012 + LIFT]);
  }
  plantLeaf(k: number) {
    const B = this.leafPlant.base, [h, hd, droop] = this.leafPlant.leaves[k]!, p: Vec3 = [B[0], B[1], h];
    const dir = v3.norm([Math.cos(hd), Math.sin(hd) * 0.6, -droop + 0.05 * Math.sin(this.t * 0.8 + k)]);
    return { p, dir, c: v3.add(p, v3.scale(dir, 0.2)) };
  }
  step(dt: number, sunAt: Vec3 | null, R: boolean) {
    this.t += dt;
    for (const f of this.flowers) f.step(dt, sunAt ? clamp(1 - d2(sunAt, f.base) / 1.6, 0, 1) : 0.2, R);
  }
  grow(x: number, y: number) {
    const rand = this.rand;
    if (this.flowers.length >= 8) this.flowers.splice(5, 1);
    const kinds: FlowerKind[] = ["daisy", "cone", "umbel"];
    const h = 0.45 + rand() * 0.5, r = 0.13 + rand() * 0.05, kind = kinds[Math.floor(rand() * 3)]!, lean = (rand() - 0.5) * 0.25;
    const f = new Flower(rand, x, y, h, r, kind, lean, 0.02);
    f.nectar = 1;
    f.fresh = true;
    this.flowers.push(f);
    return f;
  }
}

// ---------------------------------------------------------------- scene items
export type Item = { mesh: string; model: Mat4; scale: readonly number[]; pattern: number; tone: number; ramp: number; sat: number };
type Look = { pattern?: number; tone?: number; ramp?: number; sat?: number };
const item = (mesh: string, model: Mat4, scale: readonly number[], look: Look): Item => ({ mesh, model, scale, pattern: look.pattern ?? 0, tone: look.tone ?? 0, ramp: look.ramp ?? 0.4, sat: look.sat ?? 0 });

/** A cylinder between two points. */
function rod(P0: Vec3, P1: Vec3, r: number, look: Look): Item {
  const d = v3.sub(P1, P0), L = v3.len(d) || 1e-6, y = v3.scale(d, 1 / L);
  let x = v3.cross(y, [0, 0, 1]);
  if (v3.len(x) < 1e-4) x = [1, 0, 0];
  return item("cyl", frame(v3.lerp(P0, P1, 0.5), v3.norm(x), y), [r, L / 2, r], look);
}
/** A leaf (the leaf mesh), its length along `dir`, its face turned toward `face`. */
function leafItem(base: Vec3, dir: Vec3, len: number, face: Vec3, look: Look = {}): Item {
  let x = v3.cross(dir, face);
  if (v3.len(x) < 1e-4) x = v3.cross(dir, [1, 0, 0]);
  return item("leaf", frame(base, v3.norm(x), dir), [len, len, len], { pattern: 2, tone: 0.5, ramp: 0.4, sat: 0.1, ...look });
}
/** A blade (petal, leaf): its length along `dir`, its width across, flat facing `up`. */
function bladeItem(base: Vec3, dir: Vec3, len: number, wid: number, up: Vec3, look: Look): Item {
  let x = v3.cross(dir, up);
  if (v3.len(x) < 1e-4) x = v3.cross(dir, [1, 0, 0]);
  return item("sphere", frame(v3.add(base, v3.scale(dir, len / 2)), v3.norm(x), dir), [wid / 2, len / 2, Math.max(0.006, wid * 0.06)], look);
}

const X: Vec3 = [1, 0, 0], Y: Vec3 = [0, 1, 0];

/** The forest floor and sward (ground) and everything standing on it (items), as the prototype's scene(). */
export function scene(world: World, card: boolean): { ground: Item[]; items: Item[] } {
  const t = world.t, G: Item[] = [], I: Item[] = [];
  const bark: Look = { pattern: 1, tone: 0.46, ramp: 0.3 }, stem: Look = { pattern: 0, tone: 0.5, ramp: 0.38, sat: 0.08 }, leaf: Look = { pattern: 2, tone: 0.52, ramp: 0.4, sat: 0.1 };
  const E = card ? EXT : WORLD;
  G.push(item("cube", frame([0, (E.y0 + E.y1) / 2, -0.02], X, Y), [E.x, (E.y1 - E.y0) / 2, 0.02], { pattern: 5, tone: 0.24 }));
  // card: the sward a little darker than the prototype's 0.62 (06, after founder review: it read as static)
  G.push(item("grass", frame([0, 0, 0], X, Y), [1, 1, 1], { pattern: 8, tone: card ? 0.52 : 0.62 }));
  for (const [c, s] of [[[-0.95, -0.62, 0.04], [0.24, 0.17, 0.09]], [[1.25, -0.8, 0.03], [0.16, 0.12, 0.07]], [[-2.75, -0.3, 0.03], [0.13, 0.1, 0.06]]] as const)
    I.push(item("sphere", frame(c, X, Y), s, { pattern: 6, tone: 0.45, ramp: 0.3 }));
  // the fallen branch and its leafy shoot
  I.push(item("branch", frame([0, 0, 0], X, Y), [1, 1, 1], bark));
  for (const L of world.branch.leaves) I.push(leafItem(L.base, world.leafDir(L), L.len, FACE, L.perch ? { tone: 0.56 } : {}));
  // a broad-leaved plant and a fern at the back
  const B = world.leafPlant.base;
  I.push(rod(B, [B[0], B[1], 0.58], 0.016, stem));
  world.leafPlant.leaves.forEach((_, k) => { const L = world.plantLeaf(k); I.push(leafItem(L.p, L.dir, 0.36, FACE, { tone: 0.44 })); });
  const F = world.fern.base;
  for (const [hd, h, reach] of [[2.6, 0.85, 0.7], [2.15, 0.72, 0.6], [3.0, 0.66, 0.56]] as const) {
    const dir = [Math.cos(hd), Math.sin(hd) * 0.5, 0] as const, tip = v3.add(F, [dir[0] * reach, dir[1] * reach, h * 0.55]), ctrl = v3.add(F, [dir[0] * reach * 0.2, dir[1] * reach * 0.2, h]), sw = 0.03 * Math.sin(t * 0.6 + hd);
    let prev = F;
    for (let i = 1; i <= 10; i++) {
      const s = i / 10, p = v3.add(bez2(F, ctrl, tip, s), [sw * s, 0, 0]);
      I.push(rod(prev, p, lerp(0.016, 0.006, s), stem));
      if (i >= 2) {
        const d = v3.norm(v3.sub(p, prev)), side = v3.norm(v3.cross(d, UP)), len = 0.16 * Math.sin(Math.PI * (s * 0.85 + 0.1));
        for (const sg of [-1, 1]) I.push(leafItem(p, v3.norm(v3.add(v3.add(v3.scale(side, sg), v3.scale(d, 0.35)), [0, 0, -0.15])), len, FACE));
      }
      prev = p;
    }
  }
  // flowers: a stem that sways, two leaves, and a bloom that opens in your light
  for (const f of world.flowers) {
    const T = f.top(t), g = f.grow.x, ctrl: Vec3 = [f.base[0], f.base[1], f.h * g * 0.55];
    let prev = f.base;
    for (let i = 1; i <= 7; i++) { const p = bez2(f.base, ctrl, T, i / 7); I.push(rod(prev, p, 0.016 * Math.max(0.3, g), stem)); prev = p; }
    if (g > 0.3) for (const [s, hd] of [[0.3, 0.8 + f.ph], [0.5, 3.6 + f.ph]] as const) { const p = bez2(f.base, ctrl, T, s); I.push(bladeItem(p, v3.norm([Math.cos(hd), Math.sin(hd) * 0.5, 0.45]), 0.22 * g, 0.07 * g, FACE, leaf)); }
    const r = f.r * g, open = f.open.x;
    if (f.kind === "daisy") {
      const tilt = lerp(55, 6, open) * DEG;
      for (let i = 0; i < 15; i++) {
        const a = (i / 15) * 6.283 + f.ph, rad: Vec3 = [Math.cos(a), Math.sin(a), 0], d = v3.norm(v3.add(v3.scale(rad, Math.cos(tilt)), [0, 0, Math.sin(tilt)]));
        I.push(bladeItem(v3.add(T, v3.scale(rad, r * 0.16)), d, r * 0.84, r * 0.21, UP, { pattern: 3, tone: 0.8, ramp: 0.82, sat: 0.32 }));
      }
      I.push(item("sphere", frame(v3.add(T, [0, 0, r * 0.02]), X, Y), [r * 0.27, r * 0.27, r * 0.12], { pattern: 4, tone: 0.66, ramp: 0.8, sat: 0.9 }));
    } else if (f.kind === "cone") {
      const tilt = lerp(-5, -38, open) * DEG;
      for (let i = 0; i < 13; i++) {
        const a = (i / 13) * 6.283 + f.ph, rad: Vec3 = [Math.cos(a), Math.sin(a), 0], d = v3.norm(v3.add(v3.scale(rad, Math.cos(tilt)), [0, 0, Math.sin(tilt)]));
        I.push(bladeItem(v3.add(T, v3.scale(rad, r * 0.2)), d, r * 0.9, r * 0.26, UP, { pattern: 3, tone: 0.62, ramp: 0.34, sat: 0.85 }));
      }
      I.push(item("sphere", frame(v3.add(T, [0, 0, r * 0.1]), X, Y), [r * 0.3, r * 0.3, r * 0.28], { pattern: 4, tone: 0.48, ramp: 0.55, sat: 0.9 }));
    } else {
      for (let i = 0; i < 19; i++) {
        const ring = i === 0 ? 0 : i < 7 ? 1 : 2, a = (ring === 1 ? i / 6 : (i - 7) / 12) * 6.283 + f.ph, el = [90, 52, 18][ring]! * DEG * lerp(0.75, 1, open);
        const p = v3.add(T, [Math.cos(a) * Math.cos(el) * r * 0.48, Math.sin(a) * Math.cos(el) * r * 0.48, Math.sin(el) * r * 0.4]);
        I.push(item("sphere", frame(p, X, Y), [r * 0.15, r * 0.15, r * 0.1], { pattern: 7, tone: 0.72, ramp: [0.86, 0.62, 0.3][ring]!, sat: 0.9 }));
      }
    }
  }
  return { ground: G, items: I };
}
