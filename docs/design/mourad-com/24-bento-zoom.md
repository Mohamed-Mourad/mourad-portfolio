# 24 · News bento: the pointed image grows in place (desktop)

Status: founder decision, 8 Dec 2026. Direction pinned; `seed: none (pinned)`. Builds on 16-home-v2.md, section 4.1 (the bento) and 22-scroll-pins.md.

**Why:** the bento crops its screenshots to fill their cells. Pointing at one should show it whole and large, without leaving the board.

## 1. Behavior

- **Who:** the desktop and tablet preview (700 px and up), with a mouse (`hover: hover` and `pointer: fine`).
- **Pointing at an image tile:** its tile grows in place, and the other tiles shrink to make room. The bento's outer size never changes, so nothing around it moves.
- **Moving from tile to tile:** pointing at another image moves the growth to it.
  - **Feature tiles and placeholder plates** never grow. Pointing at one keeps the current state, so crossing them or a gap causes no flicker.
- **Leaving the bento:** the tiles return to their rest layout.
- **Changing the preview:** scrolling or a row hover changes the previewed item. The old bento snaps back while it is hidden.

## 2. How big

- **Method:** the bento's tracks change: its six columns and five rows.
  - **Inside the image:** the image's own columns and rows scale up together.
  - **Outside it:** the other tracks scale down together.
  - **Shared tracks:** a tile that shares tracks with the image changes with them.
- **The target:**
  - **Shape:** the image's natural aspect ratio, so it shows whole and uncropped.
  - **Size:** the largest area that ratio allows within the limits below.
  - **When the ratio can't be met:** if the limits stop the exact ratio, the closest size within them is used.
- **The limit, 56 px:** no other tile may be narrower or shorter than this, so every tile stays easy to point at. If a tile is already smaller at rest, its rest size is the limit.
- **Squeezed features:** a feature tile squeezed below 140 × 90 px has no room for its words. They fade out in `--dur-fast`, while the bordered tile stays. The words return when it grows back.

## 3. Motion

- **Timing:** the tracks change over `--dur-slow` (400 ms) on `--ease-out`, as a CSS transition of `grid-template-columns` and `grid-template-rows` between pixel track lists.
  - **Rest values:** the rest layout's tracks are frozen to pixels before the first change. They are released when the tiles are back at rest, so the bento stays fluid.
- **Only real pointer movement switches tiles** (pointermove, never pointerover). When a tile slides under a still cursor, nothing changes, so the layout can't ping-pong.
- **Reduced motion, or Stop motion:** the layout changes at once.
- **Window resize:** while grown, a resize returns the bento to rest at once.
