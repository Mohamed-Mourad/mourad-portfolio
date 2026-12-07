import { ALPHA, CELL, GAP, PITCH, glow, hash2, levelOf, noise, smooth } from "@mourad/ui/grid-cells";

/*
  The tag at a News row's right end (23-row-tag.md): on mouse hover or keyboard focus, the buttons'
  squares dissolve in round the row's arrow. The arrow itself is drawn in the grid: a block of lit
  cells with the arrow's cells left dark. Where the project has a logo, the logo sits at the tag's
  left in a round hole whose right half is cut into the cells (arcs bitten from those on its edge);
  nothing is drawn left of it, so the whole tag reads as one larger arrow. The logo is never cropped.

  While lit, the cells shimmer as the hero cards' borders do (GridBorders.tsx): each takes a new
  level from a drifting noise field at its own moment, every 600–1400 ms, and eases to it. With the
  pointer still for 5 s the shimmer rests (WCAG 2.2.2). Reduced motion, or Stop motion: no shimmer.

  The layout is in cells; CSS places the resting arrow and the logo on the same numbers
  (news.module.css, .rowTag).
*/

export const NX = 17;
export const NY = 9;
/** The arrow's block: the last eight columns, every row. */
const BLOCK = { i: 9, n: 8 };
/**
  The arrow in cells, left dark inside the block (columns 10–15, rows 1–7), one lit cell round it.
  Its head is two cells thick: one-cell strokes run into the grid's dark gaps and stop reading.
*/
const ARROW = ["..##..", "...##.", "....##", "######", "....##", "...##.", "..##.."];
const ARROW_AT = { i: 10, j: 1 };
/** The logo's hole: centered on the tag's height, 4 px clear of the block. The logo is a 44 px disc in it. */
const HOLE = { x: 33.5, y: 30.5, r: 25.5 };
/** The block's cells by level: always well lit, so the arrow's dark cells read at every level. */
const BLOCK_ALPHA = [0.5, 0.6, 0.71, 0.82, 0.94];
const BOOST = 2.6;
const GLOW_R = 72;
/** Without a logo, the first columns fade toward the left, so the field melts into the row. */
const FADE_COLS = 2;
const IN_MS = 260;
const OUT_MS = 200;
const CHANGE_MIN = 600;
const CHANGE_SPAN = 800;
/** A cell reaches about 95% of a new level in 250 ms. */
const CROSSFADE_TAU = 85;
/** How fast the noise field drifts across the tag, in noise units per ms (the hero's pace). */
const DRIFT = 0.0018;
const REST_AFTER = 5000;
const W = NX * PITCH - GAP;
const H = NY * PITCH - GAP;

type Cell = {
  i: number;
  j: number;
  x: number;
  y: number;
  /** Alpha per level. */
  alphas: number[];
  /** Order of appearing, 0 to 1. */
  t: number;
  level: number;
  alpha: number;
  next: number;
  every: number;
};
type Tag = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  cells: Cell[];
  seed: number;
  logo: boolean;
  dpr: number;
  color: string;
  lit: number;
  from: number;
  to: number;
  start: number;
  /** True while lit is easing toward to. */
  easing: boolean;
  /** When the pointer last moved over the row, or focus arrived. */
  activeAt: number;
  /** True while some cell is still easing toward its level. */
  unsettled: boolean;
};

const dark = (i: number, j: number) => ARROW[j - ARROW_AT.j]?.[i - ARROW_AT.i] === "#";
const levelAt = (c: Cell, seed: number, now: number) =>
  levelOf(noise(c.i * 0.32 + seed * 3.7 + now * DRIFT, c.j * 0.32 + seed * 1.3 + now * 0.00012));

/** A row's cells: where they are, how bright each level is for them, and when they appear. */
function cellsFor(seed: number, logo: boolean): Cell[] {
  const cx = (BLOCK.i + BLOCK.n / 2) * PITCH - GAP / 2;
  const cy = H / 2;
  const far = Math.hypot(cx, cy);
  const ink = ALPHA.ink ?? [0, 0, 0, 0, 0];
  const cells: Cell[] = [];
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const x = i * PITCH;
      const y = j * PITCH;
      if (logo) {
        // Nothing left of the hole's center; a cell wholly inside the circle is not drawn; one
        // across its edge is, and the arc is cut after.
        if (x + CELL / 2 < HOLE.x) continue;
        const corners = [Math.hypot(x - HOLE.x, y - HOLE.y), Math.hypot(x + CELL - HOLE.x, y - HOLE.y), Math.hypot(x - HOLE.x, y + CELL - HOLE.y), Math.hypot(x + CELL - HOLE.x, y + CELL - HOLE.y)];
        if (Math.max(...corners) <= HOLE.r) continue;
      }
      const order = hash2(i + 0.37 + seed, j + 0.61);
      const every = CHANGE_MIN + hash2(i + 0.91, j + 0.13 + seed) * CHANGE_SPAN;
      const base = { i, j, x, y, level: 0, alpha: 0, next: 0, every };
      if (i >= BLOCK.i) {
        // The block comes in first, so the arrow forms at once.
        if (!dark(i, j)) cells.push({ ...base, alphas: BLOCK_ALPHA, t: 0.3 * order });
        continue;
      }
      const d = Math.hypot(x + CELL / 2 - cx, y + CELL / 2 - cy);
      const g = Math.max(0, 1 - d / GLOW_R) ** 1.5;
      const fade = logo ? 1 : smooth(Math.min(1, (i + 0.5) / FADE_COLS));
      const alphas = ink.map((a) => glow(Math.min(0.9, a * BOOST), g) * fade);
      cells.push({ ...base, alphas, t: 0.55 * order + 0.45 * (d / far) });
    }
  }
  return cells;
}

/** Wires every row's tag under `root`. Returns its cleanup. */
export function watchRowTags(root: HTMLElement, still: () => boolean): () => void {
  const can = window.matchMedia("(min-width: 1280px) and (hover: hover) and (pointer: fine)");
  const tags = new Map<HTMLElement, Tag>();
  /** Tags that are lit or dissolving: the loop's work. */
  const live = new Set<Tag>();
  let frame = 0;
  let last = 0;

  const relevel = (tag: Tag, now: number, snap: boolean) => {
    for (const c of tag.cells) {
      c.level = levelAt(c, tag.seed, now);
      c.next = now + hash2(c.x + 0.5, c.y + 0.5) * c.every;
      if (snap) c.alpha = c.alphas[c.level] ?? 0;
    }
    tag.unsettled = !snap;
  };

  const setUp = (row: HTMLElement): Tag | null => {
    const slot = row.querySelector<HTMLElement>("[data-tag-slot]");
    if (!slot) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    let tag = tags.get(row);
    if (!tag) {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      slot.prepend(canvas);
      const seed = Number(row.dataset.i) || 0;
      const logo = slot.hasAttribute("data-logo");
      tag = { canvas, ctx, cells: cellsFor(seed, logo), seed, logo, dpr: 0, color: "", lit: 0, from: 0, to: 0, start: -1, easing: false, activeAt: 0, unsettled: false };
      tags.set(row, tag);
    }
    if (tag.dpr !== dpr) {
      tag.dpr = dpr;
      tag.canvas.width = Math.round(W * dpr);
      tag.canvas.height = Math.round(H * dpr);
    }
    tag.color = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || "#ecebe6";
    return tag;
  };

  const draw = (tag: Tag, dissolve: boolean) => {
    const { ctx, dpr } = tag;
    ctx.clearRect(0, 0, tag.canvas.width, tag.canvas.height);
    if (tag.lit <= 0) return;
    ctx.fillStyle = tag.color;
    for (const c of tag.cells) {
      let a = c.alpha;
      if (dissolve) {
        if (c.t >= tag.lit * 1.02) continue;
      } else a *= tag.lit;
      if (a < 0.004) continue;
      ctx.globalAlpha = a;
      const x0 = Math.round(c.x * dpr);
      const y0 = Math.round(c.y * dpr);
      ctx.fillRect(x0, y0, Math.round((c.x + CELL) * dpr) - x0, Math.round((c.y + CELL) * dpr) - y0);
    }
    ctx.globalAlpha = 1;
    if (tag.logo) {
      // The arc: the circle cut out of the cells on its edge.
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(HOLE.x * dpr, HOLE.y * dpr, HOLE.r * dpr, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
    }
  };

  /** Moves a lit tag's cells on: new levels when their moment comes, and the ease toward them. */
  const shimmer = (tag: Tag, now: number, dt: number) => {
    const resting = still() || now - tag.activeAt > REST_AFTER;
    const k = 1 - Math.exp(-dt / CROSSFADE_TAU);
    let unsettled = false;
    for (const c of tag.cells) {
      if (!resting && now >= c.next) {
        c.level = levelAt(c, tag.seed, now);
        c.next = now + c.every;
      }
      const want = c.alphas[c.level] ?? 0;
      const diff = want - c.alpha;
      if (Math.abs(diff) > 0.002) {
        c.alpha += diff * k;
        unsettled = true;
      } else c.alpha = want;
    }
    tag.unsettled = unsettled;
    return !resting || unsettled;
  };

  const tick = (now: number) => {
    frame = 0;
    const dt = last ? Math.min(64, Math.max(0, now - last)) : 16;
    last = now;
    for (const tag of live) {
      let busy = false;
      if (tag.easing) {
        if (tag.start < 0) tag.start = now;
        const dur = (tag.to ? IN_MS : OUT_MS) * Math.abs(tag.to - tag.from);
        const t = dur > 0 ? Math.min(1, (now - tag.start) / dur) : 1;
        tag.lit = tag.from + (tag.to - tag.from) * t;
        if (t >= 1) tag.easing = false;
        else busy = true;
      }
      if (tag.to === 1 && shimmer(tag, now, dt)) busy = true;
      draw(tag, true);
      if (!busy) live.delete(tag);
    }
    if (live.size) frame = requestAnimationFrame(tick);
    else last = 0;
  };
  const wake = (tag: Tag) => {
    live.add(tag);
    if (!frame) frame = requestAnimationFrame(tick);
  };

  const set = (row: HTMLElement, on: boolean) => {
    if (on === row.hasAttribute("data-tag")) return;
    const tag = on ? setUp(row) : tags.get(row);
    row.toggleAttribute("data-tag", on);
    if (!tag) return;
    const now = performance.now();
    const to = on ? 1 : 0;
    // Lighting from dark: every cell starts on this moment's level.
    if (on && tag.lit === 0) relevel(tag, now, true);
    tag.activeAt = now;
    if (still()) {
      live.delete(tag);
      tag.lit = tag.to = to;
      tag.easing = false;
      draw(tag, false);
      return;
    }
    tag.from = tag.lit;
    tag.to = to;
    tag.start = -1;
    tag.easing = true;
    wake(tag);
  };

  const rowOf = (t: EventTarget | null) => {
    const row = t instanceof Element ? t.closest<HTMLElement>("li[data-i]") : null;
    return row && root.contains(row) ? row : null;
  };
  const onOver = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || !can.matches) return;
    const row = rowOf(e.target);
    if (row) set(row, true);
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const row = rowOf(e.target);
    const tag = row ? tags.get(row) : undefined;
    if (!tag || tag.to !== 1) return;
    const now = performance.now();
    // Waking from a rest: spread the change moments out again rather than all at once.
    if (now - tag.activeAt > REST_AFTER) for (const c of tag.cells) c.next = now + hash2(c.x + 0.5, c.y + 0.5) * c.every;
    tag.activeAt = now;
    if (!still()) wake(tag);
  };
  const onOut = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const row = rowOf(e.target);
    if (!row || (e.relatedTarget instanceof Node && row.contains(e.relatedTarget))) return;
    if (!row.contains(document.activeElement) || !document.activeElement?.matches(":focus-visible")) set(row, false);
  };
  const onFocusIn = (e: FocusEvent) => {
    const row = rowOf(e.target);
    if (row && can.matches && (e.target as Element).matches(":focus-visible")) set(row, true);
  };
  const onFocusOut = (e: FocusEvent) => {
    const row = rowOf(e.target);
    if (row && !row.matches(":hover")) set(row, false);
  };
  const onMedia = () => {
    if (!can.matches) for (const row of root.querySelectorAll<HTMLElement>("li[data-tag]")) set(row, false);
  };

  root.addEventListener("pointerover", onOver);
  root.addEventListener("pointermove", onMove, { passive: true });
  root.addEventListener("pointerout", onOut);
  root.addEventListener("focusin", onFocusIn);
  root.addEventListener("focusout", onFocusOut);
  can.addEventListener("change", onMedia);
  return () => {
    cancelAnimationFrame(frame);
    root.removeEventListener("pointerover", onOver);
    root.removeEventListener("pointermove", onMove);
    root.removeEventListener("pointerout", onOut);
    root.removeEventListener("focusin", onFocusIn);
    root.removeEventListener("focusout", onFocusOut);
    can.removeEventListener("change", onMedia);
    for (const [row, tag] of tags) {
      row.removeAttribute("data-tag");
      tag.canvas.remove();
    }
  };
}
