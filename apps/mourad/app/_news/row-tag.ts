import { ALPHA, CELL, GAP, PITCH, glow, hash2, levelOf, noise, smooth } from "@mourad/ui/grid-cells";

/*
  The tag at a News row's right end (23-row-tag.md): on mouse hover or keyboard focus, the buttons'
  squares dissolve in round the row's arrow. The arrow itself is drawn in the grid: a block of lit
  cells with the arrow's cells left dark. Where the project has a logo, a round hole is cut for it,
  biting arcs out of the cells on its edge; the logo sits wholly inside the circle, never cropped.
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
/** The logo's circle: centered on the tag's height, 4 px clear of the block. Its logo is LOGO px square. */
const HOLE = { x: 33.5, y: 30.5, r: 25.5 };
export const LOGO = 32;
const IN_MS = 260;
const OUT_MS = 200;
const BOOST = 2.6;
const GLOW_R = 72;
const FADE_COLS = 2;
const W = NX * PITCH - GAP;
const H = NY * PITCH - GAP;

type Cell = { x: number; y: number; a: number; t: number };
type Tag = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  cells: Cell[];
  logo: boolean;
  dpr: number;
  color: string;
  lit: number;
  from: number;
  to: number;
  start: number;
};

const dark = (i: number, j: number) => ARROW[j - ARROW_AT.j]?.[i - ARROW_AT.i] === "#";

/** A row's cells, fixed for the page: its pattern is seeded by the row. */
function cellsFor(seed: number, logo: boolean): Cell[] {
  const cx = (BLOCK.i + BLOCK.n / 2) * PITCH - GAP / 2;
  const cy = H / 2;
  const far = Math.hypot(cx, cy);
  const alphas = ALPHA.ink ?? [0, 0, 0, 0, 0];
  const cells: Cell[] = [];
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const x = i * PITCH;
      const y = j * PITCH;
      // A cell wholly inside the circle is not drawn; one across its edge is, and the arc is cut after.
      if (logo && Math.max(Math.hypot(x - HOLE.x, y - HOLE.y), Math.hypot(x + CELL - HOLE.x, y - HOLE.y), Math.hypot(x - HOLE.x, y + CELL - HOLE.y), Math.hypot(x + CELL - HOLE.x, y + CELL - HOLE.y)) <= HOLE.r) continue;
      const d = Math.hypot(x + CELL / 2 - cx, y + CELL / 2 - cy);
      const order = hash2(i + 0.37 + seed, j + 0.61);
      if (i >= BLOCK.i) {
        // The block: lit nearly solid, so the arrow's dark cells read; it comes in first.
        if (!dark(i, j)) cells.push({ x, y, a: 0.84 + 0.08 * order, t: 0.3 * order });
        continue;
      }
      const g = Math.max(0, 1 - d / GLOW_R) ** 1.5;
      const level = levelOf(noise(i * 0.32 + seed * 3.7, j * 0.32 + seed * 1.3));
      let a = glow(Math.min(0.9, (alphas[level] ?? 0) * BOOST), g);
      a *= smooth(Math.min(1, (i + 0.5) / FADE_COLS));
      cells.push({ x, y, a, t: 0.55 * order + 0.45 * (d / far) });
    }
  }
  return cells;
}

/** Wires every row's tag under `root`. Returns its cleanup. */
export function watchRowTags(root: HTMLElement, still: () => boolean): () => void {
  const can = window.matchMedia("(min-width: 1280px) and (hover: hover) and (pointer: fine)");
  const tags = new Map<HTMLElement, Tag>();
  const moving = new Set<Tag>();
  let frame = 0;

  const setUp = (row: HTMLElement): Tag | null => {
    const known = tags.get(row);
    const slot = row.querySelector<HTMLElement>("[data-tag-slot]");
    if (!slot) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    let tag = known;
    if (!tag) {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      slot.prepend(canvas);
      const cells = cellsFor(Number(row.dataset.i) || 0, slot.hasAttribute("data-logo"));
      tag = { canvas, ctx, cells, logo: slot.hasAttribute("data-logo"), dpr: 0, color: "", lit: 0, from: 0, to: 0, start: -1 };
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
      let a = c.a;
      if (dissolve) {
        if (c.t >= tag.lit * 1.02) continue;
      } else a *= tag.lit;
      if (a < 0.004) continue;
      ctx.globalAlpha = a;
      ctx.fillRect(Math.round(c.x * dpr), Math.round(c.y * dpr), Math.round((c.x + CELL) * dpr) - Math.round(c.x * dpr), Math.round((c.y + CELL) * dpr) - Math.round(c.y * dpr));
    }
    ctx.globalAlpha = 1;
    if (tag.logo) {
      // The arcs: the circle cut out of the cells on its edge.
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(HOLE.x * dpr, HOLE.y * dpr, HOLE.r * dpr, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
    }
  };

  const tick = () => {
    frame = 0;
    const now = performance.now();
    for (const tag of moving) {
      if (tag.start < 0) tag.start = now;
      const dur = (tag.to ? IN_MS : OUT_MS) * Math.abs(tag.to - tag.from);
      const t = dur > 0 ? Math.min(1, (now - tag.start) / dur) : 1;
      tag.lit = tag.from + (tag.to - tag.from) * t;
      draw(tag, true);
      if (t >= 1) moving.delete(tag);
    }
    if (moving.size) frame = requestAnimationFrame(tick);
  };

  const set = (row: HTMLElement, on: boolean) => {
    if (on === row.hasAttribute("data-tag")) return;
    const tag = on ? setUp(row) : tags.get(row);
    row.toggleAttribute("data-tag", on);
    if (!tag) return;
    const to = on ? 1 : 0;
    if (still()) {
      moving.delete(tag);
      tag.lit = tag.to = to;
      draw(tag, false);
      return;
    }
    tag.from = tag.lit;
    tag.to = to;
    tag.start = -1;
    moving.add(tag);
    if (!frame) frame = requestAnimationFrame(tick);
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
  root.addEventListener("pointerout", onOut);
  root.addEventListener("focusin", onFocusIn);
  root.addEventListener("focusout", onFocusOut);
  can.addEventListener("change", onMedia);
  return () => {
    cancelAnimationFrame(frame);
    root.removeEventListener("pointerover", onOver);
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
