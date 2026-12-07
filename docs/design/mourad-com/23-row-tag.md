# 23 · News rows: the tag on hover (desktop)

Status: founder decision, 8 Dec 2026, from a Figma sketch. Direction pinned; `seed: none (pinned)`. Builds on 21-touch-press.md and the buttons' squares (`packages/ui/src/ButtonSquares.tsx`).

**Why:** a row's hover was a color change and a 3 px nudge. With this tag, pointing at a project gets the same squares as the site's buttons, and the project shows its logo where it has one.

## 1. The tag

- **Where:** at the right end of every row on wide screens (1280 px and up, where rows keep one line). The row's last grid column is 60 px wide, instead of 1 rem. The tag reaches left past it, across the gap and into the arm column's spare room; its faded edge ends about 10 px after "Studio". So titles keep their width: "walkforward and leakproof trader" stays on one line at 1280 px.
- **Size:** 17 × 9 cells on the hero grid's lattice (`grid-cells.ts`: 5 px cells at a 7 px pitch), which makes it 117 × 61 px. It is centered on the row vertically.
- **The arrow block:** the last 5 × 5 cells at the right, rows 2–6.
  - **At rest:** the → sits at the block's center, small and quiet, as before.
  - **On hover:** its cells swell until they touch, making one solid light square. The → grows 2.2 times and turns black (`--black`) on it, like the black letters on a button's brightest block.
- **The logo hole:** 7 × 7 cells, columns 4–10 and rows 1–7, one column of cells clear of the arrow block.
  - **Contents:** with a logo, no cells are drawn there, and the logo sits in the hole, 41 px square.
  - **Without a logo:** the hole is filled with cells like the rest.
- **The other cells:**
  - **Level:** each cell takes the noise level used on the buttons, with ink opacities 2.6 times the buttons'. The noise is seeded per row, so no two rows share a pattern.
  - **Glow:** cells near the arrow block brighten toward it, within 72 px of its center.
  - **Fade:** the first four columns fade toward the left, so the field melts into the row.

## 2. Motion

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
- **Files:** Dawy Pharmacy ERP and Gahez have logos as 192 px WebP files: `/news/dawy/logo.webp` (the mark trimmed, on transparency) and `/news/gahez/logo.webp`. The other projects have none yet.
