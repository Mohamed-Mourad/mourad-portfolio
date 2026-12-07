# 23 · News rows: the tag on hover (desktop)

Status: founder decision, 8 Dec 2026, from a Figma sketch. Direction pinned; `seed: none (pinned)`. Builds on 21-touch-press.md and the buttons' squares (`packages/ui/src/ButtonSquares.tsx`).

**Why:** a row's hover was a color change and a 3 px nudge. With this tag, pointing at a project gets the same squares as the site's buttons, and the project shows its logo where it has one.

## 1. The tag

- **Where:** at the right end of every row on wide screens (1280 px and up, where rows keep one line). The row's last grid column is 60 px wide, instead of 1 rem. The tag reaches left past it, across the gap and into the arm column's spare room; its faded edge ends about 10 px after "Studio". So titles keep their width: "walkforward and leakproof trader" stays on one line at 1280 px.
- **Size:** 17 × 9 cells on the hero grid's lattice (`grid-cells.ts`: 5 px cells at a 7 px pitch), which makes it 117 × 61 px. It is centered on the row vertically.
- **The arrow block** (founder, 8 Dec 2026: "treat the arrow as if it was blacked-out squares in the grid"): the last 8 columns, every row.
  - **Cells:** separate squares with gaps, never merged into a solid tile. They shimmer like the rest of the tag (section 2), on a brighter scale (levels 0.5, 0.6, 0.71, 0.82 and 0.94 of ink, founder 8 Dec 2026: "not all white"). Their dimmest is still well above the dark arrow.
  - **The arrow:** a 6 × 7 pattern of cells left dark (columns 10–15, rows 1–7), with one lit cell around it.
  - **Stroke width:** the head is two cells thick. One-cell strokes ran into the grid's dark gaps and stopped reading as an arrow.
  - **At rest:** the → glyph sits at the block's center, small and quiet.
  - **On hover:** the glyph grows 2.8 times as it fades, handing over to the grid's arrow.
- **The logo hole** (founder: "a sort of circle … logos must never be cropped", then "no need for completing the circle on the left side"):
  - **Shape:** a circle 25.5 px in radius, centered on the tag's height, 4 px clear of the arrow block. Only its right half is carved: cells across the arc have it cut out of them, and no cells are drawn left of the circle's center.
  - **Effect:** the field reads as one larger arrow, with the logo at its tail.
  - **The logo:** a 44 px disc, concentric with the hole (a 3.5 px ring of dark between).
  - **The file's contract:** each logo file keeps its whole mark inside its square's inscribed circle, so the disc never crops it.
  - **Without a logo:** no hole; the grid is drawn across, and its first two columns fade toward the left.
- **The other cells:**
  - **Level:** each cell takes the noise level used on the buttons, with ink opacities 2.6 times the buttons'. The noise is seeded per row, so no two rows share a pattern.
  - **Glow:** cells near the arrow block brighten toward it, within 72 px of its center.

## 2. Motion

- **Shimmer, as on the hero cards** (founder, 8 Dec 2026). While lit, each cell takes a new level from a drifting noise field at its own moment, every 600–1400 ms, and eases to it in about 250 ms.
  - **Rest:** with the pointer still for 5 s the shimmer rests, and it resumes when the pointer moves (WCAG 2.2.2).
  - **Reduced motion, or Stop motion:** no shimmer.

- **In, 260 ms:** cells dissolve in, each whole at its own moment. The order is about half random and half distance from the arrow, so the field spreads out from the arrow.
  - **Arrow:** grows in `--dur-fast` with `--ease-out`.
  - **Logo:** fades and scales from 0.9, 80 ms after the start.
- **Out, 200 ms:** the cells dissolve out the same way; the arrow and the logo return.
- **One loop:** a single rAF loop runs only while a tag is changing.
- **Reduced motion, or Stop motion:** the cells, the arrow and the logo show and hide at once.

## 3. Who sees it

- **Mouse hover, or keyboard focus on the row's link,** at 1280 px and up, on devices that can hover.
- **Not shown:**
  - below 1280 px, where the rows are compact and had no arrow;
  - on touch, where rows keep their hold behavior (21, section 5);
  - with forced colors, where the tag is hidden.
- **Hover still previews the row,** as before.

## 4. Logos

- **Data:** an optional `logo` path in a news item's frontmatter (schema: `logo`), square, under `public/`.
- **Files:** 192 px WebP files. None is made by cropping a mark:
  - `/news/dawy/logo.webp`: the mark trimmed and padded so its box fits the inscribed circle, on transparency.
  - `/news/gahez/logo.webp`: the purple G on its yellow, cut to a disc. The G lies wholly inside the disc. Yellow on a disc was chosen over removing the yellow, because a purple G alone on the near-black page has weak contrast.
  - **Bug fixed:** the first Dawy file was cropped (sharp resized it to cover the square before padding it).
