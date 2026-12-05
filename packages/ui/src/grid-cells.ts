/*
  The contribution grid's shared parts: the cell lattice, the arm opacities and the noise that
  picks each cell's level. Used by the hero cards' borders (apps/mourad GridBorders.tsx, spec 04
  section B), the brief form's border (spec 19) and every button's squares (Button.tsx).
*/

export const CELL = 5;
export const GAP = 2;
export const PITCH = CELL + GAP;
export const ROWS = 2;
/** Least distance between the card's edge and the first row of cells. */
export const INSET = 2;
/** The band of cells is ROWS cells and the gaps between them. */
export const BAND = ROWS * PITCH - GAP;

/** Share of cells at each level, 0 to 4. Level 4 is rare. */
export const SHARE = [0.34, 0.3, 0.22, 0.1, 0.04];
/**
 * Opacity per level, tuned per arm for equal brightness, not equal opacity. Level 0 is not
 * empty: like an empty day on a contributions grid it is a faint cell, so the border reads
 * as one continuous frame with brighter patches moving through it, not as a broken line.
 */
export const ALPHA: Record<string, readonly number[]> = {
  labs: [0.07, 0.16, 0.3, 0.48, 0.72],
  studio: [0.05, 0.11, 0.2, 0.33, 0.52],
  // Buttons with no arm of their own: squares in the ink, under ink labels.
  ink: [0.05, 0.1, 0.17, 0.26, 0.38],
};

export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const hash2 = (x: number, y: number) => hash(x * 157.3 + y * 71.9);
export const smooth = (t: number) => t * t * (3 - 2 * t);

/** Smooth value noise, 0 to 1. Neighbors agree, so patterns hold together and travel. */
export function noise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = smooth(x - xi);
  const yf = smooth(y - yi);
  const top = hash2(xi, yi) + (hash2(xi + 1, yi) - hash2(xi, yi)) * xf;
  const bottom = hash2(xi, yi + 1) + (hash2(xi + 1, yi + 1) - hash2(xi, yi + 1)) * xf;
  return top + (bottom - top) * yf;
}

/** Noise values that separate the five levels, found by ranking a sample of the field. */
export const THRESHOLDS = (() => {
  const sample: number[] = [];
  for (let i = 0; i < 4096; i++) sample.push(noise(hash(i) * 400, hash(i + 0.5) * 400));
  sample.sort((a, b) => a - b);
  const cuts: number[] = [];
  let total = 0;
  for (let level = 0; level < SHARE.length - 1; level++) {
    total += SHARE[level] ?? 0;
    cuts.push(sample[Math.floor(total * (sample.length - 1))] ?? 1);
  }
  return cuts;
})();

/** The level, 0 to 4, of a noise value. */
export function levelOf(value: number) {
  let level = 0;
  while (level < THRESHOLDS.length && value > (THRESHOLDS[level] ?? 1)) level++;
  return level;
}

/** The cursor's glow on a button's squares: within this many px of it, cells brighten toward the peak. */
export const GLOW_R = 40;
const GLOW_PEAK = 0.92;
/** How strongly the cursor's glow is on a cell at (dx, dy) px from its center, 0 to 1. */
export function glowAt(dx: number, dy: number) {
  const d = Math.hypot(dx, dy);
  return d >= GLOW_R ? 0 : (1 - d / GLOW_R) ** 2;
}
/** A cell's alpha under the glow. */
export const glow = (alpha: number, g: number) => alpha + (GLOW_PEAK - alpha) * g;
/**
 * How much a cell swells under the glow, in px each side: in the core the squares grow until they
 * touch, so letters there (turned black by the lens) sit on solid light, still edged in squares.
 */
export const swell = (g: number) => Math.min(1, g * 2.2) * (GAP / 2);

/**
 * The lattice origin that centers a box in its grid, as the hero cards' borders are laid out: the
 * ring two cells deep sits the same distance outside the box on opposite sides, with no part cells.
 * Cell (i, j) is at (ox + i * PITCH, oy + j * PITCH); the ring is columns 0 and 1 and the last two,
 * and rows the same.
 */
export function centered(r: { x: number; y: number; w: number; h: number }) {
  const nx = Math.ceil((r.w + 2 * (INSET + BAND) + GAP) / PITCH);
  const ny = Math.ceil((r.h + 2 * (INSET + BAND) + GAP) / PITCH);
  return { ox: r.x + (r.w - (nx * PITCH - GAP)) / 2, oy: r.y + (r.h - (ny * PITCH - GAP)) / 2, nx, ny };
}

/**
 * The 2 × 2 block of cells nearest the cursor, on a lattice with origin (ox, oy): its top-left cell.
 * These four are the brightest, swollen until they touch; on ink buttons the letters over them turn black.
 */
export function brightBlock(x: number, y: number, ox: number, oy: number) {
  const half = (PITCH + CELL) / 2;
  return { i: Math.round((x - ox - half) / PITCH), j: Math.round((y - oy - half) / PITCH) };
}
/** The block's box (fully swollen cells), from its top-left cell. */
export const blockBox = (i: number, j: number, ox: number, oy: number) => ({
  x: ox + i * PITCH - GAP / 2,
  y: oy + j * PITCH - GAP / 2,
  size: 2 * PITCH,
});
