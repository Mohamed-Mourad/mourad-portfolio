import { ALPHA, CELL, INSET, PITCH, ROWS, levelOf, noise } from "../../_site/grid-cells";

/*
  The brief form's border (19-proposal-form.md, section 5): the hero card's contribution grid, in
  Studio's color, around a box that grows from the pill to the panel.

  The cells sit on one lattice fixed to the commission block, so as the box grows, cells join the
  ring at its edges instead of sliding with it, and the ring at rest is the same cells it ended on.
  Each cell's level comes from the hero's noise field and never changes. The ripple's crest shows a
  cell's full level one brighter; once grown, the ring is faint and still (levels 0 and 1 only, like
  a touch card's resting grid).
*/

type Rect = { x: number; y: number; w: number; h: number };

const STUDIO = ALPHA.studio ?? [0.05, 0.11, 0.2, 0.33, 0.52];
/** The highest level the ring rests at. */
const CAP = 1;
/** Room round the box for the ring, in CSS px. */
const MARGIN = INSET + ROWS * PITCH + PITCH;
/** A cell's ripple starts at this share of the growth times its distance round the ring from the pill (0 to 1)... */
const REACH = 0.55;
/** ...and it rises over this share, then settles over the same again: every cell is at rest by 95%. */
const RISE = 0.2;
/** The hero's noise scale, 0.045 per px along the perimeter, per lattice step. */
const SCALE = 0.045 * PITCH;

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

  /** The resting ring round a box: painted once, nothing moves. */
  rest(r: Rect) {
    this.size(r, r);
    this.draw(r, r, null, 1);
  }

  /**
   * Draws the ring round box r. With `tau` (time through the growth, 0 to 1) the ripple runs from
   * the point of the ring nearest the pill; without it every cell shows its resting level. `vis`
   * fades the whole ring, for the way back.
   */
  draw(r: Rect, pill: Rect, tau: number | null, vis: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    this.clear();
    if (vis <= 0.002) return;
    ctx.fillStyle = this.color;
    const xl = r.x - INSET;
    const xr = r.x + r.w + INSET;
    const yt = r.y - INSET;
    const yb = r.y + r.h + INSET;
    // The last lattice column wholly left of the box, the first wholly right; the same for rows.
    const iA = Math.floor((xl - CELL) / PITCH);
    const iB = Math.ceil(xr / PITCH);
    const jA = Math.floor((yt - CELL) / PITCH);
    const jB = Math.ceil(yb / PITCH);
    const W = xr - xl;
    const H = yb - yt;
    const per = 2 * (W + H);
    const s0 = Math.min(Math.max(pill.x + pill.w / 2 - xl, 0), W);
    const size = Math.round(CELL * this.dpr);

    const cell = (i: number, j: number) => {
      const ci = i - this.i0;
      const cj = j - this.j0;
      if (ci < 0 || cj < 0 || ci >= this.cols || cj >= this.rows) return;
      const full = levelOf(noise(i * SCALE + 0.5, j * SCALE + 0.5));
      const level = Math.min(full, CAP);
      const rest = STUDIO[level] ?? 0;
      let a = rest;
      if (tau !== null) {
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
        if (local <= 0) a = 0;
        else if (local < 1) a = up * local;
        else if (local < 2) a = up + (rest - up) * (local - 1);
      }
      a *= vis;
      if (a < 0.004) return;
      ctx.globalAlpha = a;
      ctx.fillRect(Math.round(ci * PITCH * this.dpr), Math.round(cj * PITCH * this.dpr), size, size);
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
    ctx.globalAlpha = 1;
  }
}
