import { ALPHA, CELL, INSET, PITCH, ROWS, brightBlock, centered, glow, glowAt, hash2, levelOf, noise, swell } from "@mourad/ui/grid-cells";

/*
  The squares of "Start a project" (19-proposal-form.md, section 5): the hero card's contribution
  grid, in Studio's color.

  - Hover: the squares dissolve in over the button and in a ring two cells deep round it; under the
    cursor they glow.
  - Click: the squares inside dissolve away, and the ring stays, growing with the box into the
    panel's border. A crest ripples round it as it grows, then it settles faint and still.

  The lattice is centered on the box, as on a hero card, so the ring sits the same distance outside
  every side. While the box grows, the lattice's origin slides (by less than half a cell) from the
  one that centers the button to the one that centers the panel: cells keep their indices, so they
  join the ring at its edges instead of sliding with it, and the ring ends centered on the panel.
  Each cell's level comes from the hero's noise field by its index and never changes; its place in
  a dissolve comes from a hash of its index.
*/

export type Rect = { x: number; y: number; w: number; h: number };
export type Origin = { ox: number; oy: number };

const STUDIO = ALPHA.studio ?? [0.05, 0.11, 0.2, 0.33, 0.52];
/** The highest level the ring rests at, once grown. */
const REST_CAP = 1;
/** The highest level a lit ring shows, and the cells inside the button (lower: the label sits on them). */
const RING_CAP = 3;
const FILL_CAP = 2;
/** Room round the box for the ring, in CSS px: its inset, two rows, and a step of slack. */
const MARGIN = INSET + ROWS * PITCH + PITCH;
/** A cell's crest starts at this share of the growth times its distance round the ring from the button (0 to 1)... */
const REACH = 0.55;
/** ...and it rises over this share, then settles over the same again: every cell is at rest by 95%. */
const RISE = 0.2;
/** The hero's noise scale, 0.045 per px along the perimeter, per lattice step. */
const SCALE = 0.045 * PITCH;

const levelAt = (i: number, j: number) => levelOf(noise(i * SCALE + 0.5, j * SCALE + 0.5));
/** A cell's place in a dissolve, 0 to 1. */
const rank = (i: number, j: number) => hash2(i + 0.37, j + 0.61);

/** The lattice origin that centers a box. */
export const originOf = (r: Rect): Origin => {
  const c = centered(r);
  return { ox: c.ox, oy: c.oy };
};

/** Between two origins, the short way round (they are equal modulo a lattice step). */
export function originBetween(a: Origin, b: Origin, t: number): Origin {
  const step = (from: number, to: number) => {
    let d = (to - from) % PITCH;
    if (d > PITCH / 2) d -= PITCH;
    if (d < -PITCH / 2) d += PITCH;
    return from + d * t;
  };
  return { ox: step(a.ox, b.ox), oy: step(a.oy, b.oy) };
}

/** The ring's bounds round a box, in lattice indices for an origin: the last column wholly left of it, the first wholly right; rows the same. */
function bounds(r: Rect, o: Origin) {
  const xl = r.x - INSET;
  const xr = r.x + r.w + INSET;
  const yt = r.y - INSET;
  const yb = r.y + r.h + INSET;
  return {
    xl,
    xr,
    yt,
    yb,
    iA: Math.floor((xl - CELL - o.ox) / PITCH),
    iB: Math.ceil((xr - o.ox) / PITCH),
    jA: Math.floor((yt - CELL - o.oy) / PITCH),
    jB: Math.ceil((yb - o.oy) / PITCH),
  };
}

/** Whether a cell at (x, y) lies wholly within a box. */
const within = (x: number, y: number, b: Rect) => x >= b.x && y >= b.y && x + CELL <= b.x + b.w && y + CELL <= b.y + b.h;

export class GridRing {
  private ctx: CanvasRenderingContext2D | null;
  private left = 0;
  private top = 0;
  private dpr = 1;

  constructor(
    private canvas: HTMLCanvasElement,
    private color: string,
  ) {
    this.ctx = canvas.getContext("2d");
  }

  /** Sizes the canvas to cover both boxes and the ring round them. */
  size(a: Rect, b: Rect) {
    this.left = Math.floor(Math.min(a.x, b.x) - MARGIN);
    this.top = Math.floor(Math.min(a.y, b.y) - MARGIN);
    const w = Math.ceil(Math.max(a.x + a.w, b.x + b.w) + MARGIN) - this.left;
    const h = Math.ceil(Math.max(a.y + a.h, b.y + b.h) + MARGIN) - this.top;
    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.canvas.style.left = `${this.left}px`;
    this.canvas.style.top = `${this.top}px`;
  }

  clear() {
    this.ctx?.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  private begin() {
    const ctx = this.ctx;
    if (!ctx) return null;
    this.clear();
    ctx.fillStyle = this.color;
    return ctx;
  }

  /** One cell at block position (x, y); `e` swells it by that many px each side (under the cursor's glow, until cells touch). */
  private put(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, e = 0) {
    if (a < 0.004) return;
    const d = this.dpr;
    const cx = x - this.left;
    const cy = y - this.top;
    ctx.globalAlpha = Math.min(1, a);
    const x0 = Math.round((cx - e) * d);
    const y0 = Math.round((cy - e) * d);
    ctx.fillRect(x0, y0, Math.round((cx + CELL + e) * d) - x0, Math.round((cy + CELL + e) * d) - y0);
  }

  /**
   * The button's squares: the ring round it and the cells wholly inside it, `amount` of the way in (0 to 1).
   * With `dissolve` each cell appears whole at its own moment; without it (reduced motion) all fade together.
   * With `cursor` (block px) the cells near it glow, brightest right under it.
   */
  drawButton(r: Rect, amount: number, dissolve: boolean, cursor: { x: number; y: number } | null = null) {
    const ctx = this.begin();
    if (!ctx || amount <= 0) return;
    const o = originOf(r);
    const { iA, iB, jA, jB } = bounds(r, o);
    // The 2 × 2 block nearest the cursor is the brightest.
    const blk = cursor ? brightBlock(cursor.x, cursor.y, o.ox, o.oy) : null;
    for (let j = jA - 1; j <= jB + 1; j++) {
      for (let i = iA - 1; i <= iB + 1; i++) {
        const x = o.ox + i * PITCH;
        const y = o.oy + j * PITCH;
        const inside = i > iA && i < iB && j > jA && j < jB;
        if (inside && !within(x, y, r)) continue;
        let a = STUDIO[Math.min(levelAt(i, j), inside ? FILL_CAP : RING_CAP)] ?? 0;
        const inBlock = !!blk && (i === blk.i || i === blk.i + 1) && (j === blk.j || j === blk.j + 1);
        const g = inBlock ? 1 : cursor ? glowAt(x + CELL / 2 - cursor.x, y + CELL / 2 - cursor.y) : 0;
        if (g > 0) a = glow(a, g);
        if (dissolve) {
          if (rank(i, j) < amount) this.put(ctx, x, y, a, swell(g));
        } else this.put(ctx, x, y, a * amount, swell(g));
      }
    }
    ctx.globalAlpha = 1;
  }

  /** The resting ring round a box: painted once, nothing moves. */
  rest(r: Rect) {
    this.size(r, r);
    this.drawGrow(r, r, originOf(r), r, null, 0, 1, 0);
  }

  /**
   * The ring round box r as it grows from the button.
   * - `o`: the lattice origin now (originBetween the button's and the panel's).
   * - `origin`: where the crest starts (the button).
   * - `tau`: time through the growth, 0 to 1, for the crest; null shows every cell at rest.
   * - `lit`: how lit the ring was by hover when the growth began (0 to 1): cells hold that until the crest reaches them.
   * - `vis`: fades the whole ring, for the way back.
   * - `inside`: how much of the button's inside is still squares (1 to 0), dissolving away.
   */
  drawGrow(r: Rect, button: Rect, o: Origin, origin: Rect, tau: number | null, lit: number, vis: number, inside: number) {
    const ctx = this.begin();
    if (!ctx || vis <= 0.002) return;
    const { xl, xr, yt, yb, iA, iB, jA, jB } = bounds(r, o);
    const W = xr - xl;
    const H = yb - yt;
    const per = 2 * (W + H);
    const s0 = Math.min(Math.max(origin.x + origin.w / 2 - xl, 0), W);

    const cell = (i: number, j: number) => {
      const full = levelAt(i, j);
      const rest = STUDIO[Math.min(full, REST_CAP)] ?? 0;
      const x = o.ox + i * PITCH;
      const y = o.oy + j * PITCH;
      let a = rest;
      if (tau !== null) {
        const before = lit * (STUDIO[Math.min(full, RING_CAP)] ?? 0);
        const across = Math.min(Math.max(x + CELL / 2 - xl, 0), W);
        const down = Math.min(Math.max(y + CELL / 2 - yt, 0), H);
        // Distance along the ring, clockwise from the top-left corner.
        const s = j <= jA ? across : j >= jB ? W + H + (W - across) : i >= iB ? W + down : 2 * W + H + (H - down);
        const away = Math.abs(s - s0);
        const d = Math.min(away, per - away) / (per / 2);
        // The crest: the cell's own level one brighter, as on a hero card that is awake.
        const up = STUDIO[Math.min(full + 1, 4)] ?? rest;
        const local = (tau - REACH * d) / RISE;
        if (local <= 0) a = before;
        else if (local < 1) a = before + (up - before) * local;
        else if (local < 2) a = up + (rest - up) * (local - 1);
      }
      this.put(ctx, x, y, a * vis);
    };

    for (let j = jA - 1; j <= jB + 1; j++) {
      if (j <= jA || j >= jB) for (let i = iA - 1; i <= iB + 1; i++) cell(i, j);
      else {
        cell(iA - 1, j);
        cell(iA, j);
        cell(iB, j);
        cell(iB + 1, j);
      }
    }

    // The button's inside, dissolving away: its own cells (wholly within it), and only those still inside the ring.
    if (inside > 0) {
      const btn = bounds(button, o);
      for (let j = Math.max(btn.jA + 1, jA + 1); j < Math.min(btn.jB, jB); j++)
        for (let i = Math.max(btn.iA + 1, iA + 1); i < Math.min(btn.iB, iB); i++) {
          const x = o.ox + i * PITCH;
          const y = o.oy + j * PITCH;
          if (within(x, y, button) && rank(i, j) < inside) this.put(ctx, x, y, (STUDIO[Math.min(levelAt(i, j), FILL_CAP)] ?? 0) * vis);
        }
    }
    ctx.globalAlpha = 1;
  }
}
