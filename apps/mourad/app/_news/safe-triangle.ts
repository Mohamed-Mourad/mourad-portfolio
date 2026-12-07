/*
  Safe triangles for News's rows (25-safe-triangle.md). A row previews its item when the pointer
  reaches it, but a mouse heading from a row to its preview crosses the rows above or below on the
  way. While the pointer moves toward the preview, inside the triangle from where it was a moment
  ago to the preview's near edge, the rows it crosses wait. One it rests on (REST_MS), or keeps
  moving over outside the triangle, takes the preview as before.

  Mouse only: touch and pen pick at once, and keyboard focus is handled by the caller.
*/

/** The pointer resting this long on a waiting row means it was meant: that row is previewed. */
const REST_MS = 120;
/** The triangle's apex moves on once the pointer is this far (px) from it, so jitter cannot break it. */
const STRIDE = 6;
/** The base reaches this far (px) above and below the preview, for a pointer aiming at its corners. */
const PAD = 12;

type Pt = { x: number; y: number };

/** Whether p is inside the triangle a, b, c (either winding). */
function inside(p: Pt, a: Pt, b: Pt, c: Pt) {
  const s = (p1: Pt, p2: Pt, p3: Pt) => (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
  const d1 = s(p, a, b);
  const d2 = s(p, b, c);
  const d3 = s(p, c, a);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}

/**
  Calls `pick(row)` when the pointer means a row. `active()` is the previewed row; `preview()` the
  box the pointer may be heading for (null when there is none on screen, as on phones).
*/
export function watchSafeTriangle(
  root: HTMLElement,
  active: () => HTMLElement | null,
  preview: () => DOMRect | null,
  pick: (row: HTMLElement) => void,
): () => void {
  let apex: Pt | null = null;
  let waiting: HTMLElement | null = null;
  let timer = 0;

  const rowAt = (t: EventTarget | null) => {
    const row = t instanceof Element ? t.closest<HTMLElement>("li[data-i]") : null;
    return row && root.contains(row) ? row : null;
  };
  const settle = () => {
    window.clearTimeout(timer);
    timer = 0;
    waiting = null;
  };
  const take = (row: HTMLElement) => {
    settle();
    pick(row);
  };

  /** Whether the pointer at p, coming from the apex, is heading for the preview. */
  const heading = (p: Pt) => {
    const box = preview();
    if (!apex || !box || !box.width || box.left <= apex.x) return false;
    return inside(p, apex, { x: box.left, y: box.top - PAD }, { x: box.left, y: box.bottom + PAD });
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const p = { x: e.clientX, y: e.clientY };
    const row = rowAt(e.target);
    const current = active();
    if (!row || row === current) {
      // On the previewed row, in the gap or on the preview itself: nothing waits.
      if (row === current || !heading(p)) settle();
    } else if (heading(p)) {
      // Crossing a row on the way to the preview: it waits, and is taken only if the pointer rests on it.
      waiting = row;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (waiting) take(waiting);
      }, REST_MS);
    } else take(row);
    if (!apex || Math.hypot(p.x - apex.x, p.y - apex.y) >= STRIDE) apex = p;
  };
  const onOver = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return; // the move that follows decides
    const row = rowAt(e.target);
    if (row) pick(row);
  };
  const onLeave = () => {
    settle();
    apex = null;
  };

  root.addEventListener("pointermove", onMove, { passive: true });
  root.addEventListener("pointerover", onOver);
  root.addEventListener("pointerleave", onLeave);
  return () => {
    settle();
    root.removeEventListener("pointermove", onMove);
    root.removeEventListener("pointerover", onOver);
    root.removeEventListener("pointerleave", onLeave);
  };
}
