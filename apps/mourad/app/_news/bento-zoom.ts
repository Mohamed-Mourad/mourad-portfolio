/*
  The preview bento's pointed image grows in place (24-bento-zoom.md). The bento's tracks change:
  the image's own columns and rows scale up together, the others down together, toward the largest
  size at the image's own aspect ratio that leaves every other tile at least MIN px each way. The
  bento's outer size never changes. CSS transitions the track lists (news.module.css, .tiles).
*/

const MIN = 56;
/** A feature tile squeezed below this (px) has no room for its words: they fade out until it grows back. */
const WORDS = { w: 140, h: 90 };
/** How long the return to rest takes before the frozen tracks are released (--dur-slow, and a margin). */
const SETTLE_MS = 460;

type Span = { el: HTMLElement; c0: number; c1: number; r0: number; r1: number };

const px = (list: string) =>
  list
    .split(" ")
    .map(parseFloat)
    .filter((n) => Number.isFinite(n));

/** Which tracks a box covers: the index of the first and one past the last. */
function range(start: number, end: number, tracks: number[], gap: number): [number, number] {
  let at = 0;
  let a = -1;
  let b = tracks.length;
  for (let k = 0; k < tracks.length; k++) {
    if (a < 0 && Math.abs(at - start) < 1.5) a = k;
    at += tracks[k]!;
    if (Math.abs(at - end) < 1.5) {
      b = k + 1;
      break;
    }
    at += gap;
  }
  return [Math.max(0, a), b];
}

/** The track sizes after scaling the tracks in [k0, k1) to total `inner`, and the rest to fill what is left. */
function scaled(rest: number[], k0: number, k1: number, inner: number): number[] {
  const total = rest.reduce((s, v) => s + v, 0);
  const inside = rest.slice(k0, k1).reduce((s, v) => s + v, 0);
  const outside = total - inside;
  return rest.map((v, k) => (k >= k0 && k < k1 ? (v * inner) / inside : outside > 0 ? (v * (total - inner)) / outside : v));
}

/** The span a tile covers in one direction, at these tracks. */
const extent = (tracks: number[], k0: number, k1: number, gap: number) =>
  tracks.slice(k0, k1).reduce((s, v) => s + v, 0) + (k1 - k0 - 1) * gap;

/**
  The range of `inner` (the image's tracks' total) at which every other tile keeps at least its
  limit in this direction. Each tile's extent is linear in `inner`, so the range is one interval.
*/
function allowed(rest: number[], k0: number, k1: number, gap: number, others: [number, number, number][]) {
  const total = rest.reduce((s, v) => s + v, 0);
  const inside = rest.slice(k0, k1).reduce((s, v) => s + v, 0);
  if (inside >= total - 0.5) return [total, total] as const;
  let lo = Infinity;
  let hi = -Infinity;
  for (let x = 0; x <= total; x += 1) {
    const t = scaled(rest, k0, k1, x);
    if (others.every(([a, b, min]) => extent(t, a, b, gap) >= min - 0.01)) {
      lo = Math.min(lo, x);
      hi = Math.max(hi, x);
    }
  }
  return lo <= hi ? ([lo, hi] as const) : ([inside, inside] as const);
}

/** Wires the bentos under `previews`. Returns its cleanup. */
export function watchBentoZoom(previews: HTMLElement, still: () => boolean): () => void {
  const can = window.matchMedia("(min-width: 700px) and (hover: hover) and (pointer: fine)");
  let grid: HTMLElement | null = null;
  let rest: { cols: number[]; rows: number[]; cg: number; rg: number; spans: Span[] } | null = null;
  let current: HTMLElement | null = null;
  let settle = 0;

  const unsqueeze = (g: HTMLElement) => {
    for (const t of g.querySelectorAll("[data-squeezed]")) t.removeAttribute("data-squeezed");
  };
  const release = (g: HTMLElement) => {
    unsqueeze(g);
    g.style.gridTemplateColumns = "";
    g.style.gridTemplateRows = "";
    g.removeAttribute("data-zoom");
  };

  /** Measures the rest layout and freezes it in pixels, so the change can transition. */
  const freeze = (g: HTMLElement) => {
    window.clearTimeout(settle);
    if (grid && grid !== g) {
      release(grid);
      rest = null;
    }
    grid = g;
    if (rest) return rest;
    const cs = getComputedStyle(g);
    const cols = px(cs.gridTemplateColumns);
    const rows = px(cs.gridTemplateRows);
    const cg = parseFloat(cs.columnGap) || 0;
    const rg = parseFloat(cs.rowGap) || 0;
    const box = g.getBoundingClientRect();
    const spans: Span[] = [];
    for (const el of g.children) {
      if (!(el instanceof HTMLElement) || !el.offsetWidth) continue;
      const r = el.getBoundingClientRect();
      const [c0, c1] = range(r.left - box.left, r.right - box.left, cols, cg);
      const [r0, r1] = range(r.top - box.top, r.bottom - box.top, rows, rg);
      spans.push({ el, c0, c1, r0, r1 });
    }
    g.style.gridTemplateColumns = cols.map((v) => `${v}px`).join(" ");
    g.style.gridTemplateRows = rows.map((v) => `${v}px`).join(" ");
    g.setAttribute("data-zoom", "");
    void g.offsetWidth; // the frozen values are the transition's start
    rest = { cols, rows, cg, rg, spans };
    return rest;
  };

  const grow = (tile: HTMLElement, img: HTMLImageElement) => {
    const g = tile.parentElement;
    if (!g) return;
    const r = freeze(g);
    const me = r.spans.find((s) => s.el === tile);
    if (!me) return;
    const others = r.spans.filter((s) => s !== me);
    const colLim = others.map((s) => [s.c0, s.c1, Math.min(MIN, extent(r.cols, s.c0, s.c1, r.cg))] as [number, number, number]);
    const rowLim = others.map((s) => [s.r0, s.r1, Math.min(MIN, extent(r.rows, s.r0, s.r1, r.rg))] as [number, number, number]);
    const [xlo, xhi] = allowed(r.cols, me.c0, me.c1, r.cg, colLim);
    const [ylo, yhi] = allowed(r.rows, me.r0, me.r1, r.rg, rowLim);
    const gx = (me.c1 - me.c0 - 1) * r.cg;
    const gy = (me.r1 - me.r0 - 1) * r.rg;
    const ratio = img.naturalWidth / img.naturalHeight;
    // The largest box at the image's ratio within both ranges; the closest allowed if none fits.
    let h = Math.min((xhi + gx) / ratio, yhi + gy);
    h = Math.max(h, ylo + gy);
    const w = Math.min(Math.max(h * ratio, xlo + gx), xhi + gx);
    const cols = scaled(r.cols, me.c0, me.c1, w - gx);
    const rows = scaled(r.rows, me.r0, me.r1, h - gy);
    g.style.gridTemplateColumns = cols.map((v) => `${v.toFixed(2)}px`).join(" ");
    g.style.gridTemplateRows = rows.map((v) => `${v.toFixed(2)}px`).join(" ");
    for (const s of others) {
      const tight = s.el.dataset.kind === "feature" && (extent(cols, s.c0, s.c1, r.cg) < WORDS.w || extent(rows, s.r0, s.r1, r.rg) < WORDS.h);
      s.el.toggleAttribute("data-squeezed", tight);
    }
    tile.removeAttribute("data-squeezed");
    current = tile;
  };

  /** Back to rest: the frozen rest values, then (once there) fluid tracks again. */
  const back = (instant = false) => {
    current = null;
    const g = grid;
    if (!g || !rest) return;
    if (instant || still()) {
      release(g);
      grid = null;
      rest = null;
      return;
    }
    g.style.gridTemplateColumns = rest.cols.map((v) => `${v}px`).join(" ");
    g.style.gridTemplateRows = rest.rows.map((v) => `${v}px`).join(" ");
    unsqueeze(g);
    window.clearTimeout(settle);
    settle = window.setTimeout(() => {
      if (current || grid !== g) return;
      release(g);
      grid = null;
      rest = null;
    }, SETTLE_MS);
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || !can.matches) return;
    const tile = (e.target as Element).closest<HTMLElement>("[data-kind]");
    if (!tile || tile === current || !tile.closest("[data-on]")) return;
    const img = tile.querySelector<HTMLImageElement>("img[data-zoomable]");
    // Features, plates and images not yet loaded keep the current state.
    if (!img || !img.naturalWidth) return;
    grow(tile, img);
  };
  const onLeave = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    back();
  };
  const onResize = () => back(true);
  // The previewed item changed: the old bento snaps back while it hides.
  const changes = new MutationObserver(() => {
    if (grid && !grid.closest("[data-on]")) back(true);
  });
  changes.observe(previews, { subtree: true, attributes: true, attributeFilter: ["data-on"] });

  const surfaces = Array.from(previews.querySelectorAll<HTMLElement>("[data-kind]"))
    .map((t) => t.parentElement)
    .filter((g, k, all): g is HTMLElement => !!g && all.indexOf(g) === k);
  previews.addEventListener("pointermove", onMove, { passive: true });
  for (const g of surfaces) g.addEventListener("pointerleave", onLeave);
  window.addEventListener("resize", onResize);
  return () => {
    window.clearTimeout(settle);
    changes.disconnect();
    previews.removeEventListener("pointermove", onMove);
    for (const g of surfaces) g.removeEventListener("pointerleave", onLeave);
    window.removeEventListener("resize", onResize);
    if (grid) release(grid);
  };
}
