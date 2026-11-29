# 11 · The footer and the shared layout

Status: specced for prompt 10. Direction pinned; `seed: none (pinned)`.

## The footer (every page)

The page opens on the name and closes on it.

**Top row** (`id="footer-contact"`, the second skip link's target):
- "Get in touch" (the secondary pill → `/contact`) and the contact email as a text link (`mailto:`), Geist 1rem, underline on hover. The email is a **placeholder** (`hello@mourad.com`) until the founder decides it.
- Layout: one row, 24 px apart, left edge of the measure; wraps on a phone.
- On `/contact` the pill would point at the page itself, so it hides there (it is marked `aria-current`); the email stays.

**Middle row:**
- Left: "Cairo" in Geist Mono 0.8125rem, Soft Ink. (No clock here; the clock is the masthead's.)
- Right (left-aligned below 700 px): the arm switcher as a sentence of plain links, Geist 1rem, each at least 44 px tall: "Mourad →" (`/`), "Labs ↗", "Studio ↗", "Robotics ↗", then "Privacy →" (`/privacy`). "Careers →" appears only when there are roles (`14-other-pages.md`). The current site, Mourad, is marked `aria-current` on the home page.
- 48 px above, 48 px below.

**The wordmark, edge to edge:**
- The same outline path as the masthead (`WORDMARK_MASK`), the full width of the viewport (no gutters), height `100vw / 3.5434`, filled with the same bars of light (`--bar-line`, `--bar-period`, Lamp Paper, the half-brightness between bars). Its bars run full height: no darkening at the top of the letters.
- **Its columns fall up:** above the wordmark, the stems' columns (`WORDMARK_STEMS`, at the wordmark's full width) rise from the letters to the footer's top edge, fading upward to nothing (0.13 at the letters, the hero's shaft opacity, 0 at the top), the mirror of the hero.
- `aria-hidden`; the footer's last element; nothing under it. The page's bottom edge cuts nothing: the wordmark's baseline sits on the page's foot, so descender-free "Mourad" ends flush.
- **Behaviour:** server-rendered CSS only. It does not join the hero's WebGL scene: that scene is sized to the hero and runs only on desktop pointers; joining it would cost a second canvas. Nothing in the footer animates.
- **Forced colours:** the wordmark is drawn solid in `CanvasText` (as the masthead's is).

**Landmark:** `<footer>` (contentinfo), outside `main`, with an `h2` "Mourad" visually hidden.

**At 390:** the rows stack; the pill and the email on one row if they fit, else the email below; the wordmark is 390 × 133 px.

## The compact masthead (every page but the home page)

- The hero's masthead at reduced size: the wordmark at 160 px wide (120 px below 700 px), with its bars of light (the CSS still; no WebGL on inner pages), as the home link "Mourad, home".
- Beside it, on the same row, the dateline: the sentence nav (Labs, Studio, Robotics, About), the Cairo clock, the Contact pill. Below 700 px: the wordmark, the clock and the Contact pill on the first row; the nav alone across the second (it would not fit beside the clock at 342 px).
- The Contact pill and the footer links carry `aria-current="page"` on their own page (`CurrentLink`); the current pill has a Warm Paper Ink border.
- A hairline under it (the one hairline, as on the hero). `<header>` (banner).
- The current page's nav link has `aria-current="page"` and keeps its underline.
- No shafts falling from the small wordmark: the light lives on the home page.

## Route transitions

- Between mourad.com pages, `react-view-transitions` (`<ViewTransition>`): the compact masthead is named (`view-transition-name: masthead`), so it holds still while the page content cross-fades (old out 200 ms, new in 240 ms, `ease`). From the home page, the hero's masthead and the compact one are different elements: the whole page cross-fades.
- Reduced motion: no transition (`@media (prefers-reduced-motion: reduce)` sets the view-transition animations to none).
- The arm cards keep their handoff curtain; it is for leaving the site.

## Accessibility

- Every footer link at least 44 px tall; focus is the default double ring.
- The footer's wordmark is decoration; the home link is the masthead's.
