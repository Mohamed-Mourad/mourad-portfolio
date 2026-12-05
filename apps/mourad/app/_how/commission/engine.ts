/**
 * The commission drawings' line (spec 18, revised 5 Dec 2026 with the founder).
 *
 * The ink on the paper is laid and lifted by a few threads (THREADS). Each thread is a pen with a
 * loose line trailing behind it:
 * - Arriving from outside, the pens draw the step's drawing in pen order. Their lines are empty, so
 *   only the ink shows: a hand drawing.
 * - Moving to another step, the pens run back along the strokes they own, peeling the ink off the
 *   page: what comes off is their trailing line, which floats, straightens and wiggles. Nothing
 *   breaks. The pens then fly along spiralling paths to the new step, lines trailing, and draw the
 *   new drawing in the same order and at the same pace as a drawing from outside, their lines
 *   feeding into the strokes until they are used up.
 * - Leaving, the ink retracts and any line still in the air is reeled in.
 * Every transition is planned from the line as it is at that moment, so any interruption is just a
 * new plan. Framework-free: the caller owns the clock, the canvas and the events.
 */

export type ArtData = {
  box: [number, number];
  S: number;
  P: number;
  drawings: { name: string; groups: number[]; pts: number[] }[];
};
export type Box = { x: number; y: number; w: number; h: number };
type Pt = [number, number];

/* ----- Timings, ms ----- */
const DRAW_TOTAL = 1200; // a whole drawing, arriving from outside or from another step
const DRAW_OVERLAP = 0.82; // the next stroke starts when the previous is this far drawn
const DRAW_MIN = 40;
const UNREEL_TOTAL = 420; // peeling a whole drawing off the page
const UNREEL_MIN = 24;
const ERASE = 320;
const FLY = [260, 420, 560, 680]; // by columns travelled: under a quarter, 1, 2, 3
const INTENT = 90; // nothing is drawn at a new step sooner than this after pointing at it
const HOP_MAX = 220; // a pen's short flight from one stroke to the next
const FADE_IN = 160;
const FADE_OUT = 120;

/* ----- The threads ----- */
const THREADS = 3;
const Q = 44; // points per trailing line
const AIR = 0.28; // a trailing line is this much shorter than the ink it came from
const SIM_DT = 1000 / 120;
const DAMP = 0.55; // little momentum: the lines drift, they never whip
const SMOOTH = 0.32;
const FLOW = 9; // px/s: a breath of air, so the loose lines never hang dead
const LIFT = [14, 22, 30]; // px: each thread's flight arcs a little higher than the last, so they travel as a ribbon
const WAVE_AMP = 4.5; // px: the wave that runs along a line in the air, largest at its free end
const WAVE_LEN = 90; // px
const WAVE_SPEED = 1.1; // waves per second, travelling from the pen to the free end

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const inCubic = (t: number) => t * t * t;
const sine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

type Stroke = { pts: Float32Array; cum: Float32Array; len: number };
type Ink = { s: Stroke; k: number; j: number; ext: number; seq: number };
type Seg =
  | { kind: "un"; ink: Ink; e0: number; t0: number; t1: number }
  | { kind: "lay"; ink: Ink; e0: number; t0: number; t1: number }
  | { kind: "fly"; a: Pt; b: Pt; t0: number; t1: number; phase: number };
type Thread = {
  segs: Seg[];
  start: Pt; // pen position when the plan was made
  t: number; // plan time
  p: Float32Array; // trailing line, point 0 at the pen
  q: Float32Array; // previous positions (verlet)
  len0: number; // line length when the plan was made
  c: number; // how much line each px of laid ink uses
  phase: number;
  shrink: number; // erase: line length goes from len0 to 0 over [t, t + shrink]
};

function pointAt(s: Stroke, e: number): Pt {
  const L = s.len * clamp01(e);
  const n = s.cum.length;
  let lo = 0, hi = n - 1;
  while (lo < hi - 1) {
    const m = (lo + hi) >> 1;
    if (s.cum[m]! <= L) lo = m;
    else hi = m;
  }
  const d = s.cum[hi]! - s.cum[lo]!;
  const f = d ? (L - s.cum[lo]!) / d : 0;
  return [s.pts[lo * 2]! + (s.pts[hi * 2]! - s.pts[lo * 2]!) * f, s.pts[lo * 2 + 1]! + (s.pts[hi * 2 + 1]! - s.pts[lo * 2 + 1]!) * f];
}

/** Durations in proportion to length, each starting when the previous is DRAW_OVERLAP done, fitted to `total`. */
function schedule(lens: number[], total: number, min: number): { start: number; dur: number }[] {
  const plan = (k: number) => {
    let t = 0;
    return lens.map((l) => {
      const d = Math.max(min, l * k);
      const r = { start: t, dur: d };
      t += d * DRAW_OVERLAP;
      return r;
    });
  };
  if (!lens.length) return [];
  let lo = 0.0001, hi = 100;
  for (let it = 0; it < 50; it++) {
    const m = (lo + hi) / 2;
    const p = plan(m);
    const last = p[p.length - 1]!;
    if (last.start + last.dur > total) hi = m;
    else lo = m;
  }
  return plan(lo);
}

export class LineArt {
  private boxes: Box[] = [];
  private strokes: Stroke[][] = []; // each drawing's strokes at its own box, in pen order
  private inks: Ink[] = [];
  private threads: Thread[] = [];
  private mode: "empty" | "live" | "erase" | "fade" = "empty";
  private at: number | null = null;
  private seq = 0;
  private simT = 0;
  private reduced = false;
  private erase: { t0: number; e0: Map<Ink, number> } | null = null;
  private wave = new Float32Array(Q * 2);
  private fades: { k: number; a0: number; a1: number; t0: number; dur: number; goal: number }[] = [];

  constructor(private readonly data: ArtData) {
    for (let i = 0; i < THREADS; i++) {
      this.threads.push({ segs: [], start: [0, 0], t: 0, p: new Float32Array(Q * 2), q: new Float32Array(Q * 2), len0: 0, c: 0, phase: (i / THREADS) * Math.PI * 2, shrink: 0 });
    }
  }

  /** Where each step's drawing sits, in canvas CSS px. Anything running snaps to its end. */
  setBoxes(boxes: Box[]) {
    this.boxes = boxes;
    const [bw, bh] = this.data.box;
    const P = this.data.P;
    this.strokes = this.data.drawings.map((d, k) => {
      const b = boxes[k]!;
      const s = Math.min(b.w / bw, b.h / bh);
      // centred across the box (each drawing is as wide as it is), standing on its bottom edge
      let right = 0;
      for (let i = 0; i < d.pts.length; i += 2) right = Math.max(right, d.pts[i]!);
      const ox = (b.w - right * s) / 2;
      const X = (v: number) => b.x + ox + v * s;
      const Y = (v: number) => b.y + b.h - bh * s + v * s;
      // strands of one group are consecutive pieces of one stroke: join them back
      const out: Stroke[] = [];
      let cur: number[] = [];
      for (let i = 0; i < d.groups.length; i++) {
        if (i > 0 && d.groups[i]! !== d.groups[i - 1]!) {
          out.push(this.mk(cur));
          cur = [];
        }
        for (let p = cur.length ? 1 : 0; p < P; p++) cur.push(X(d.pts[(i * P + p) * 2]!), Y(d.pts[(i * P + p) * 2 + 1]!));
      }
      if (cur.length) out.push(this.mk(cur));
      return out;
    });
    if (this.mode === "live" && this.at !== null) this.settle(this.at);
    else if (this.mode === "erase") this.clear();
  }

  setReduced(on: boolean) {
    if (on === this.reduced) return;
    this.reduced = on;
    this.clear();
  }

  /** Nothing drawn, at once (scrolled away, or switching modes). */
  clear() {
    this.mode = "empty";
    this.at = null;
    this.inks = [];
    this.erase = null;
    this.fades = [];
    for (const th of this.threads) this.resetThread(th, 0);
  }

  /** Point at step k, or leave (null). */
  target(k: number | null, now: number) {
    if (this.reduced) return this.fadeTo(k, now);
    if (k === this.at && this.mode === "live") return;
    this.advance(now);
    if (k === null) {
      if (this.mode === "empty") return;
      this.mode = "erase";
      this.erase = { t0: now, e0: new Map(this.inks.map((ink) => [ink, ink.ext])) };
      for (const th of this.threads) {
        const pen = this.penAt(th, now);
        th.len0 = this.lenAt(th, now);
        th.segs = [];
        th.start = pen;
        th.t = now;
        th.shrink = ERASE;
      }
      return;
    }
    this.plan(k, now);
    this.mode = "live";
    this.at = k;
  }

  /** Advance to time `now`. Returns true while anything is still moving. */
  frame(now: number): boolean {
    if (this.mode === "fade") return this.stepFades(now);
    if (this.mode === "empty") return false;
    this.advance(now);
    if (this.mode === "erase") {
      const e = this.erase!;
      const k = inCubic(clamp01((now - e.t0) / ERASE));
      for (const ink of this.inks) ink.ext = (e.e0.get(ink) ?? 0) * (1 - k);
      if (now - e.t0 >= ERASE) {
        this.clear();
        return false;
      }
      return true;
    }
    // live: still moving while any segment is running or any line is in the air
    const busy = this.threads.some((th) => th.segs.some((s) => s.t1 > now) || this.lenAt(th, now) > 0.5);
    if (!busy) this.inks = this.inks.filter((i) => i.ext > 0);
    return busy;
  }

  /** Draw into ctx (scaled to CSS px and cleared by the caller; stroke style set by the caller). */
  draw(ctx: CanvasRenderingContext2D) {
    if (this.mode === "fade") {
      for (const f of this.fades) {
        if (f.a1 <= 0) continue;
        ctx.globalAlpha = f.a1;
        ctx.beginPath();
        for (const s of this.strokes[f.k]!) this.inkPath(ctx, s, 1);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }
    if (this.mode === "empty") return;
    ctx.beginPath();
    for (const ink of this.inks) if (ink.ext > 0) this.inkPath(ctx, ink.s, ink.ext);
    for (const th of this.threads) {
      if (this.lenAt(th, this.simT) < 1) continue;
      const p = this.waved(th);
      ctx.moveTo(p[0]!, p[1]!);
      for (let i = 1; i < Q - 1; i++) ctx.quadraticCurveTo(p[i * 2]!, p[i * 2 + 1]!, (p[i * 2]! + p[i * 2 + 2]!) / 2, (p[i * 2 + 1]! + p[i * 2 + 3]!) / 2);
      ctx.lineTo(p[(Q - 1) * 2]!, p[(Q - 1) * 2 + 1]!);
    }
    ctx.stroke();
  }

  // ----- planning ---------------------------------------------------------------------------------

  private plan(k: number, now: number) {
    const L = THREADS;
    const pens = this.threads.map((th) => this.penAt(th, now));
    const lens0 = this.threads.map((th) => this.lenAt(th, now));
    // Ink of this drawing stays and is finished; any other ink is peeled off, latest first.
    this.inks = this.inks.filter((i) => i.ext > 0);
    const keep = new Map<number, Ink>();
    for (const ink of this.inks) if (ink.k === k) keep.set(ink.j, ink);
    const peel = this.inks.filter((i) => i.k !== k).sort((a, b) => b.seq - a.seq);

    for (let i = 0; i < L; i++) {
      const th = this.threads[i]!;
      th.segs = [];
      th.start = pens[i]!;
      th.t = now;
      th.len0 = lens0[i]!;
      th.shrink = 0;
      if (th.len0 < 1) this.resetThread(th, now, pens[i]!);
    }
    // peel: round-robin, so neighbouring strokes come off on different threads
    const un = schedule(peel.map((i) => i.ext * i.s.len), UNREEL_TOTAL * Math.min(1, peel.length / 6), UNREEL_MIN);
    const free = this.threads.map(() => now);
    peel.forEach((ink, n) => {
      const th = this.threads[n % L]!;
      const a = pointAt(ink.s, ink.ext);
      let t0 = now + un[n]!.start;
      if (!th.segs.length) {
        // the pen first goes to the end of the ink it will peel; invisibly if it has no line yet
        if (th.len0 < 1) th.start = a;
        else t0 = Math.max(t0, now + this.hopTime(th.start, a));
      }
      t0 = Math.max(t0, free[n % L]!);
      th.segs.push({ kind: "un", ink, e0: ink.ext, t0, t1: t0 + un[n]!.dur });
      free[n % L] = t0 + un[n]!.dur;
    });
    // lay: the whole drawing in pen order, at a fresh drawing's pace, stroke j on thread j % L
    const strokes = this.strokes[k]!;
    const todo = strokes.map((s, j) => ({ s, j, e0: keep.get(j)?.ext ?? 0 })).filter((x) => x.e0 < 1);
    const lay = schedule(todo.map((x) => (1 - x.e0) * x.s.len), DRAW_TOTAL * Math.min(1, todo.length / 6), DRAW_MIN);
    // each thread flies from where it is when its peeling is done to the start of its first stroke
    const arrive: number[] = [];
    for (let i = 0; i < L; i++) {
      const th = this.threads[i]!;
      const first = todo.findIndex((_, n) => n % L === i);
      const b = first >= 0 ? pointAt(todo[first]!.s, todo[first]!.e0) : this.centre(k);
      const last = th.segs[th.segs.length - 1];
      const from = last ? this.endPos(last) : th.start;
      const t0 = last ? last.t1 : now;
      const hasLine = th.len0 >= 1 || th.segs.length > 0;
      if (!hasLine) {
        th.start = b; // nothing to see: the pen is simply there
        arrive.push(now);
        continue;
      }
      const d = this.flyTime(from, b);
      th.segs.push({ kind: "fly", a: from, b, t0, t1: t0 + d, phase: th.phase });
      arrive.push(t0 + d);
    }
    const tLay = Math.max(now + (peel.length ? INTENT : 0), arrive[0]! ?? now);
    todo.forEach((x, n) => {
      const i = n % L;
      const th = this.threads[i]!;
      const last = th.segs[th.segs.length - 1];
      let t0 = Math.max(tLay + lay[n]!.start, arrive[i]!);
      if (last && last.kind !== "fly") t0 = Math.max(t0, last.t1 + 30);
      let ink = keep.get(x.j);
      if (!ink) {
        ink = { s: x.s, k, j: x.j, ext: 0, seq: this.seq++ };
        this.inks.push(ink);
      }
      th.segs.push({ kind: "lay", ink, e0: x.e0, t0, t1: t0 + lay[n]!.dur });
    });
    // line bookkeeping: whatever a thread peels becomes line; its laying uses all of it up
    for (const th of this.threads) {
      let reel = 0, used = 0;
      for (const s of th.segs) {
        if (s.kind === "un") reel += s.e0 * s.ink.s.len;
        if (s.kind === "lay") used += (1 - s.e0) * s.ink.s.len;
      }
      th.c = used > 0 ? (th.len0 + AIR * reel) / used : 0;
      if (used === 0 && th.len0 + reel > 0) th.shrink = Math.max(400, (th.segs[th.segs.length - 1]?.t1 ?? now) - now + 300);
    }
  }

  private settle(k: number) {
    this.inks = this.strokes[k]!.map((s, j) => ({ s, k, j, ext: 1, seq: this.seq++ }));
    for (const th of this.threads) this.resetThread(th, 0);
  }

  private centre(k: number): Pt {
    const b = this.boxes[k]!;
    return [b.x + b.w / 2, b.y + b.h * 0.5];
  }

  private flyTime(a: Pt, b: Pt) {
    const col = (this.boxes[0]?.w ?? 280) + 24;
    const c = Math.hypot(b[0] - a[0], b[1] - a[1]) / col;
    if (c <= 0.25) return FLY[0]!;
    if (c <= 1) return FLY[0]! + (FLY[1]! - FLY[0]!) * ((c - 0.25) / 0.75);
    if (c <= 2) return FLY[1]! + (FLY[2]! - FLY[1]!) * (c - 1);
    return FLY[2]! + (FLY[3]! - FLY[2]!) * Math.min(c - 2, 1);
  }

  private hopTime(a: Pt, b: Pt) {
    return Math.min(HOP_MAX, 60 + Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.2);
  }

  // ----- the pens ---------------------------------------------------------------------------------

  private startPos(s: Seg): Pt {
    if (s.kind === "fly") return s.a;
    return pointAt(s.ink.s, s.e0);
  }

  private endPos(s: Seg): Pt {
    if (s.kind === "fly") return s.b;
    return pointAt(s.ink.s, s.kind === "un" ? 0 : 1);
  }

  private flyPos(s: Extract<Seg, { kind: "fly" }>, t: number): Pt {
    const e = inOut(clamp01((t - s.t0) / (s.t1 - s.t0)));
    const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1];
    const lift = LIFT[Math.round((s.phase / (Math.PI * 2)) * THREADS) % THREADS]! * Math.min(1, Math.hypot(dx, dy) / 160);
    return [s.a[0] + dx * e, s.a[1] + dy * e - lift * Math.sin(Math.PI * e)];
  }

  /** Where a thread's pen is at time t, and (as a side effect) how far its inks are drawn. */
  private penAt(th: Thread, t: number): Pt {
    let prev: Seg | null = null;
    for (const s of th.segs) {
      if (t < s.t0) {
        // between two segments: hop (or, waiting after a flight, hover, then hop)
        const a = prev ? this.endPos(prev) : th.start;
        const ta = prev ? prev.t1 : th.t;
        const b = this.startPos(s);
        const gap = s.t0 - ta;
        const hop = Math.min(gap, this.hopTime(a, b));
        if (t < s.t0 - hop) return this.hover(a, t - ta, th.phase);
        const h0 = this.hover(a, s.t0 - hop - ta, th.phase);
        const e = sine(clamp01((t - (s.t0 - hop)) / hop));
        const lift = Math.min(18, Math.hypot(b[0] - h0[0], b[1] - h0[1]) * 0.3) * Math.sin(Math.PI * e);
        return [h0[0] + (b[0] - h0[0]) * e, h0[1] + (b[1] - h0[1]) * e - lift];
      }
      if (t <= s.t1) {
        const f = clamp01((t - s.t0) / (s.t1 - s.t0));
        if (s.kind === "fly") return this.flyPos(s, t);
        if (s.kind === "un") {
          s.ink.ext = s.e0 * (1 - inOut(f));
          return pointAt(s.ink.s, s.ink.ext);
        }
        s.ink.ext = s.e0 + (1 - s.e0) * inOut(f);
        return pointAt(s.ink.s, s.ink.ext);
      }
      if (s.kind === "un") s.ink.ext = 0;
      if (s.kind === "lay") s.ink.ext = 1;
      prev = s;
    }
    return prev ? this.hover(this.endPos(prev), prev.kind === "fly" ? t - prev.t1 : 0, th.phase) : th.start;
  }

  /** A pen waiting in the air rises and falls a little. */
  private hover(a: Pt, dt: number, phase: number): Pt {
    if (dt <= 0) return a;
    const w = clamp01(dt / 250);
    return [a[0], a[1] - 5 * w * Math.sin((dt / 1000) * Math.PI * 2 * 0.6 + phase * 0.3)];
  }

  /** The length of a thread's line at time t: what it has peeled, less what it has laid. */
  private lenAt(th: Thread, t: number): number {
    if (th.shrink > 0) return th.len0 * (1 - clamp01((t - th.t) / th.shrink));
    let reel = 0, used = 0;
    for (const s of th.segs) {
      if (t <= s.t0) break;
      const f = inOut(clamp01((t - s.t0) / (s.t1 - s.t0)));
      if (s.kind === "un") reel += s.e0 * f * s.ink.s.len;
      if (s.kind === "lay") used += (1 - s.e0) * f * s.ink.s.len;
    }
    return Math.max(0, th.len0 + AIR * reel - th.c * used);
  }

  // ----- the lines in the air ---------------------------------------------------------------------

  private resetThread(th: Thread, t: number, at: Pt = [0, 0]) {
    th.segs = [];
    th.len0 = 0;
    th.c = 0;
    th.shrink = 0;
    th.t = t;
    th.start = at;
    for (let i = 0; i < Q; i++) {
      th.p[i * 2] = th.q[i * 2] = at[0];
      th.p[i * 2 + 1] = th.q[i * 2 + 1] = at[1];
    }
  }

  /** Step the lines (fixed steps, so a recording is exact), and the inks with them. */
  private advance(now: number) {
    if (now < this.simT) this.simT = now;
    let steps = 0;
    while (this.simT + SIM_DT <= now && steps < 240) {
      this.simT += SIM_DT;
      steps++;
      for (const th of this.threads) this.stepLine(th, this.simT);
    }
    for (const th of this.threads) this.penAt(th, now); // inks exactly at `now`
  }

  private stepLine(th: Thread, t: number) {
    const p = th.p, q = th.q;
    const pen = this.penAt(th, t);
    const len = this.lenAt(th, t);
    const seg = len / (Q - 1);
    const s = t / 1000;
    const dt = SIM_DT / 1000;
    for (let i = 1; i < Q; i++) {
      const x = p[i * 2]!, y = p[i * 2 + 1]!;
      const vx = (x - q[i * 2]!) * DAMP, vy = (y - q[i * 2 + 1]!) * DAMP;
      q[i * 2] = x;
      q[i * 2 + 1] = y;
      // the air: a slow, curling flow, stronger towards the free end
      const w = (i / (Q - 1)) * FLOW * dt;
      const fx = Math.sin(y * 0.045 + s * 1.9 + th.phase) + 0.6 * Math.sin(x * 0.023 - s * 1.3);
      const fy = Math.cos(x * 0.04 - s * 1.6 + th.phase) + 0.6 * Math.cos(y * 0.031 + s * 1.1);
      p[i * 2] = x + vx + fx * w;
      p[i * 2 + 1] = y + vy + fy * w;
    }
    q[0] = p[0]!;
    q[1] = p[1]!;
    p[0] = pen[0];
    p[1] = pen[1];
    this.constrain(p, seg);
    // the line straightens: kinks and curls it took from the strokes relax, more so towards its free end
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 1; i < Q - 1; i++) {
        const k = SMOOTH * Math.sqrt(i / (Q - 1));
        p[i * 2] = p[i * 2]! + k * ((p[i * 2 - 2]! + p[i * 2 + 2]!) / 2 - p[i * 2]!);
        p[i * 2 + 1] = p[i * 2 + 1]! + k * ((p[i * 2 - 1]! + p[i * 2 + 3]!) / 2 - p[i * 2 + 1]!);
      }
      const e = (Q - 1) * 2;
      p[e] = p[e]! + SMOOTH * (2 * p[e - 2]! - p[e - 4]! - p[e]!);
      p[e + 1] = p[e + 1]! + SMOOTH * (2 * p[e - 1]! - p[e - 3]! - p[e + 1]!);
    }
    this.constrain(p, seg);
  }

  /** Inextensible: each point sits exactly one segment behind the one before it. */
  private constrain(p: Float32Array, seg: number) {
    let lx = 0, ly = 1;
    for (let i = 1; i < Q; i++) {
      let dx = p[i * 2]! - p[i * 2 - 2]!, dy = p[i * 2 + 1]! - p[i * 2 - 1]!;
      let d = Math.hypot(dx, dy);
      if (d < 1e-4) {
        dx = lx;
        dy = ly;
        d = 1;
      }
      lx = dx / d;
      ly = dy / d;
      p[i * 2] = p[i * 2 - 2]! + lx * seg;
      p[i * 2 + 1] = p[i * 2 - 1]! + ly * seg;
    }
  }

  /** A line in the air, with a wave running along it from the pen to its free end. */
  private waved(th: Thread): Float32Array {
    const p = th.p;
    const out = this.wave;
    const t = this.simT / 1000;
    let along = 0;
    out[0] = p[0]!;
    out[1] = p[1]!;
    for (let i = 1; i < Q; i++) {
      const x = p[i * 2]!, y = p[i * 2 + 1]!;
      const px = p[i * 2 - 2]!, py = p[i * 2 - 1]!;
      const nx = p[Math.min(i + 1, Q - 1) * 2]!, ny = p[Math.min(i + 1, Q - 1) * 2 + 1]!;
      along += Math.hypot(x - px, y - py);
      let tx = nx - px, ty = ny - py;
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl;
      ty /= tl;
      const grow = i / (Q - 1); // calm at the pen, freest at the end
      const a = WAVE_AMP * grow * Math.sin((along / WAVE_LEN) * Math.PI * 2 - t * WAVE_SPEED * Math.PI * 2 + th.phase);
      out[i * 2] = x - ty * a;
      out[i * 2 + 1] = y + tx * a;
    }
    return out;
  }

  // ----- drawing helpers --------------------------------------------------------------------------

  private mk(flat: number[]): Stroke {
    const pts = Float32Array.from(flat);
    const n = pts.length / 2;
    const cum = new Float32Array(n);
    for (let i = 1; i < n; i++) cum[i] = cum[i - 1]! + Math.hypot(pts[i * 2]! - pts[i * 2 - 2]!, pts[i * 2 + 1]! - pts[i * 2 - 1]!);
    return { pts, cum, len: cum[n - 1]! };
  }

  private inkPath(ctx: CanvasRenderingContext2D, s: Stroke, e: number) {
    const L = s.len * e;
    const n = s.cum.length;
    ctx.moveTo(s.pts[0]!, s.pts[1]!);
    for (let i = 1; i < n; i++) {
      if (s.cum[i]! <= L) {
        ctx.lineTo(s.pts[i * 2]!, s.pts[i * 2 + 1]!);
        continue;
      }
      const d = s.cum[i]! - s.cum[i - 1]!;
      const f = d ? (L - s.cum[i - 1]!) / d : 0;
      ctx.lineTo(s.pts[i * 2 - 2]! + (s.pts[i * 2]! - s.pts[i * 2 - 2]!) * f, s.pts[i * 2 - 1]! + (s.pts[i * 2 + 1]! - s.pts[i * 2 - 1]!) * f);
      break;
    }
  }

  // ----- reduced motion: finished drawings fade in and out ----------------------------------------

  private fadeTo(k: number | null, now: number) {
    this.mode = "fade";
    for (const f of this.fades) {
      f.a0 = f.a1;
      f.t0 = now;
      f.goal = f.k === k ? 1 : 0;
      f.dur = f.goal ? FADE_IN : FADE_OUT;
    }
    if (k !== null && !this.fades.some((f) => f.k === k)) this.fades.push({ k, a0: 0, a1: 0, t0: now, dur: FADE_IN, goal: 1 });
    this.at = k;
  }

  private stepFades(now: number): boolean {
    let moving = false;
    this.fades = this.fades.filter((f) => {
      const t = clamp01((now - f.t0) / f.dur);
      f.a1 = f.a0 + (f.goal - f.a0) * t;
      if (t < 1) moving = true;
      return !(f.goal === 0 && t >= 1);
    });
    return moving;
  }
}
