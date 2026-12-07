import { ALPHA, CELL, GAP, PITCH, glow, hash2, levelOf, noise, smooth, swell } from "@mourad/ui/grid-cells";

/*
  The tag at a News row's right end (23-row-tag.md): on mouse hover or keyboard focus, the buttons'
  squares dissolve in round the row's arrow, whose block of cells swells solid under a black arrow,
  with a hole left for the project's logo. The layout is in cells; CSS places the arrow and the logo
  on the same numbers (news.module.css, .rowTag).
*/

export const NX = 17;
export const NY = 9;
const CORE = { i: 12, j: 2, n: 5 };
const HOLE = { i: 4, j: 1, n: 7 };
const IN_MS = 260;
const OUT_MS = 200;
const BOOST = 2.6;
const GLOW_R = 72;
const FADE_COLS = 4;
const W = NX * PITCH - GAP;
const H = NY * PITCH - GAP;

type Cell = { x: number; y: number; a: number; e: number; t: number };
type Tag = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  cells: Cell[];
  dpr: number;
  color: string;
  lit: number;
  from: number;
  to: number;
  start: number;
};

const inBox = (i: number, j: number, b: { i: number; j: number; n: number }) =>
  i >= b.i && i < b.i + b.n && j >= b.j && j < b.j + b.n;

/** A row's cells, fixed for the page: its pattern is seeded by the row. */
function cellsFor(seed: number, logo: boolean): Cell[] {
  const cx = (CORE.i + CORE.n / 2) * PITCH - GAP / 2;
  const cy = (CORE.j + CORE.n / 2) * PITCH - GAP / 2;
  const far = Math.hypot(cx, cy);
  const alphas = ALPHA.ink ?? [0, 0, 0, 0, 0];
  const cells: Cell[] = [];
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      if (logo && inBox(i, j, HOLE)) continue;
      const x = i * PITCH;
      const y = j * PITCH;
      const d = Math.hypot(x + CELL / 2 - cx, y + CELL / 2 - cy);
      const core = inBox(i, j, CORE);
      const g = core ? 1 : Math.max(0, 1 - d / GLOW_R) ** 1.5;
      const level = levelOf(noise(i * 0.32 + seed * 3.7, j * 0.32 + seed * 1.3));
      let a = glow(Math.min(0.9, (alphas[level] ?? 0) * BOOST), g);
      a *= smooth(Math.min(1, (i + 0.5) / FADE_COLS));
      cells.push({ x, y, a, e: core ? GAP / 2 : swell(g * 0.6), t: 0.55 * hash2(i + 0.37 + seed, j + 0.61) + 0.45 * (d / far) });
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
      tag = { canvas, ctx, cells, dpr: 0, color: "", lit: 0, from: 0, to: 0, start: -1 };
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
      const x0 = Math.round((c.x - c.e) * dpr);
      const y0 = Math.round((c.y - c.e) * dpr);
      ctx.fillRect(x0, y0, Math.round((c.x + CELL + c.e) * dpr) - x0, Math.round((c.y + CELL + c.e) * dpr) - y0);
    }
    ctx.globalAlpha = 1;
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
