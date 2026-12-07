# 25 · News rows: safe triangles

Status: founder decision, 8 Dec 2026. Direction pinned; `seed: none (pinned)`. Builds on 16-home-v2.md, section 4.1 and 24-bento-zoom.md.

**Why:** pointing at a row previews its item. But a mouse heading from a row to its preview, to point at an image (24), usually crosses the rows above or below it. Each row it crossed took the preview over, so the visitor arrived at the wrong project.

## Behavior (`app/_news/safe-triangle.ts`)

- **The triangle:** its apex is where the pointer was a moment ago, and its base is the previewed bento's near (left) edge, reaching 12 px above and below it.
  - **The apex moves on** once the pointer is 6 px from it, so the triangle follows the path and the mouse's jitter can't break it.
- **Crossing a row inside the triangle:** while the pointer moves toward the preview, the rows it crosses wait. The preview stays on the row it came from.
- **A waiting row is taken in two cases:**
  - the pointer rests on it for 120 ms (it was meant);
  - the pointer moves over it outside the triangle (straight up or down, or away from the preview).
- **Unchanged:**
  - moving straight between rows switches each one at once, as before;
  - keyboard focus picks a row at once;
  - touch and pen pick on contact; the phones' hold and scroll are untouched;
  - with no preview on screen (phones), there is no triangle.
- **Mouse only.**
