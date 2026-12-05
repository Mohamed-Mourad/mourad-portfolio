import { ALPHA, CELL, INSET, PITCH, ROWS, glow, glowAt, hash2, levelOf, noise, swell } from "@mourad/ui/grid-cells";

/*
  The squares of "Start a project" (19-proposal-form.md, section 5): the hero card's contribution
  grid, in Studio's color.

  - Hover: the squares dissolve in over the button and in a ring two cells deep round it.
  - Click: the squares inside dissolve away, and the ring stays, growing with the box into the
    panel's border. A crest ripples round it as it grows, then it settles faint and still.

  The cells sit on one lattice fixed to the commission block, so as the box grows, cells join the
  ring at its edges instead of sliding with it, and the ring at rest is the same cells it ended on.
  Each cell's level comes from the hero's noise field and never changes; each cell's place in a
  dissolve comes from a hash of its position.
*/

export type Rect = { x: number; y: number; w: number; h: number };

const STUDIO = ALPHA.studio ?? [0.05, 0.11, 0.2, 0.33, 0.52];
/** The highest level the ring rests at, once grown. */
const REST_CAP = 1;
/** The highest level a lit ring shows, and the cells inside the button (lower: the label sits on them). */
const RING_CAP = 3;
const FILL_CAP = 2;
/** Room round the box for the ring, in CSS px. */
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

/** The lattice bounds of the ring round a box: the last column wholly left of it, the first wholly right; rows the same. */
function bounds(r: Rect) {
  const xl = r.x - INSET;
  const xr = r.x + r.w + INSET;
  const yt = r.y - INSET;
  const yb = r.y + r.h + INSET;
  return {
    xl,
    xr,
    yt,
    yb,
    iA: Math.floor((xl - CELL) / PITCH),
    iB: Math.ceil(xr / PITCH),
    jA: Math.floor((yt - CELL) / PITCH),
    jB: Math.ceil(yb / PITCH),
  };
}

export class GridRing {
  private ctx: CanvasRenderingContext2D | null;
  private i0 = 0;
  private j0 = 0;
  private cols = 0;
  private rows = 0;
  private dpr = 1;

  constructor(
    private canvas: HTMLCanvasElement,
    private color: string,
  ) {
    this.ctx = canvas.getContext("2d");
  }

  /** Sizes the canvas to cover both boxes and the ring round them, on whole lattice cells. */
  size(a: Rect, b: Rect) {
    const left = Math.min(a.x, b.x) - MARGIN;
    const top = Math.min(a.y, b.y) - MARGIN;
    const right = Math.max(a.x + a.w, b.x + b.w) + MARGIN;
    const bottom = Math.max(a.y + a.h, b.y + b.h) + MARGIN;
    this.i0 = Math.floor(left / PITCH);
    this.j0 = Math.floor(top / PITCH);
    this.cols = Math.ceil(right / PITCH) - this.i0;
    this.rows = Math.ceil(bottom / PITCH) - this.j0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = this.cols * PITCH;
    const h = this.rows * PITCH;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.canvas.style.left = `${this.i0 * PITCH}px`;
    this.canvas.style.top = `${this.j0 * PITCH}px`;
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

  /** One cell; `e` swells it by that many px each side (under the cursor's glow, until cells touch). */
  private put(ctx: CanvasRenderingContext2D, i: number, j: number, a: number, e = 0) {
    const ci = i - this.i0;
    const cj = j - this.j0;
    if (a < 0.004 || ci < 0 || cj < 0 || ci >= this.cols || cj >= this.rows) return;
    const d = this.dpr;
    ctx.globalAlpha = Math.min(1, a);
    const x0 = Math.round((ci * PITCH - e) * d);
    const y0 = Math.round((cj * PITCH - e) * d);
    ctx.fillRect(x0, y0, Math.round((ci * PITCH + CELL + e) * d) - x0, Math.round((cj * PITCH + CELL + e) * d) - y0);
  }

  /**
   * The button's squares: the ring round it and the cells inside, `amount` of the way in (0 to 1).
   * With `dissolve` each cell appears whole at its own moment; without it (reduced motion) all fade together.
   * With `cursor` (block px) the cells near it glow, brightest right under it.
   */
  drawButton(r: Rect, amount: number, dissolve: boolean, cursor: { x: number; y: number } | null = null) {
    const ctx = this.begin();
    if (!ctx || amount <= 0) return;
    const { iA, iB, jA, jB } = bounds(r);
    for (let j = jA - 1; j <= jB + 1; j++) {
      for (let i = iA - 1; i <= iB + 1; i++) {
        const inside = i > iA && i < iB && j > jA && j < jB;
        let a = STUDIO[Math.min(levelAt(i, j), inside ? FILL_CAP : RING_CAP)] ?? 0;
        const g = cursor ? glowAt(i * PITCH + CELL / 2 - cursor.x, j * PITCH + CELL / 2 - cursor.y) : 0;
        if (g > 0) a = glow(a, g);
        if (dissolve) {
          if (rank(i, j) < amount) this.put(ctx, i, j, a, swell(g));
        } else this.put(ctx, i, j, a * amount, swell(g));
      }
    }
    ctx.globalAlpha = 1;
  }

  /** The resting ring round a box: painted once, nothing moves. */
  rest(r: Rect) {
    this.size(r, r);
    this.drawGrow(r, r, r, null, 0, 1, 0);
  }

  /**
   * The ring round box r as it grows from the button.
   * - `tau`: time through the growth, 0 to 1, for the crest; null shows every cell at rest.
   * - `lit`: how lit the ring was by hover when the growth began (0 to 1): cells hold that until the crest reaches them.
   * - `vis`: fades the whole ring, for the way back.
   * - `inside`: how much of the button's inside is still squares (1 to 0), dissolving away.
   */
  drawGrow(r: Rect, button: Rect, origin: Rect, tau: number | null, lit: number, vis: number, inside: number) {
    const ctx = this.begin();
    if (!ctx || vis <= 0.002) return;
    const { xl, xr, yt, yb, iA, iB, jA, jB } = bounds(r);
    const W = xr - xl;
    const H = yb - yt;
    const per = 2 * (W + H);
    const s0 = Math.min(Math.max(origin.x + origin.w / 2 - xl, 0), W);

    const cell = (i: number, j: number) => {
      const full = levelAt(i, j);
      const rest = STUDIO[Math.min(full, REST_CAP)] ?? 0;
      let a = rest;
      if (tau !== null) {
        const before = lit * (STUDIO[Math.min(full, RING_CAP)] ?? 0);
        const cx = i * PITCH + CELL / 2;
        const cy = j * PITCH + CELL / 2;
        const across = Math.min(Math.max(cx - xl, 0), W);
        const down = Math.min(Math.max(cy - yt, 0), H);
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
      this.put(ctx, i, j, a * vis);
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

    // The button's inside, dissolving away: only its own cells, and only those still inside the ring.
    if (inside > 0) {
      const btn = bounds(button);
      for (let j = Math.max(btn.jA + 1, jA + 1); j < Math.min(btn.jB, jB); j++)
        for (let i = Math.max(btn.iA + 1, iA + 1); i < Math.min(btn.iB, iB); i++)
          if (rank(i, j) < inside) this.put(ctx, i, j, (STUDIO[Math.min(levelAt(i, j), FILL_CAP)] ?? 0) * vis);
    }
    ctx.globalAlpha = 1;
  }
}
