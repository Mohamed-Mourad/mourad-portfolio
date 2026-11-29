# 10 · The homepage below the cards

Status: specced for prompt 10; built in `apps/mourad/app/_home/`. Direction pinned (`DESIGN.md`, `01-mourad.com.md`); `seed: none (pinned)`.
Order, from `01-mourad.com.md`: hero and cards → **statement → how the arms connect → latest from all three (hidden) → founder note** → footer (`11-footer.md`).

Everything sits on the same Wall Black, in the same measure as the hero (`min(1312px, 50svh × 3.5434)` plus gutters), on the same left edge. **The bars of light are the only ornament**, and only the footer's wordmark earns them here. No rules, no boxes, no cards.

## Rhythm

| Width | Space between sections | Gutter |
| --- | --- | --- |
| ≥ 1280 | 128 px | 64 px |
| 1024–1279 | 128 px | 40 px |
| 700–1023 | 96 px | 32 px |
| < 700 | 64 px | 24 px |

Each section has an `h2` (visually hidden where the design has no visible heading) and is a `section` with `aria-labelledby`.

## 1. The statement

- **Says:** one paragraph. A Geist 600 claim running straight into an Instrument Serif explanation of what Mourad is and why the three arms belong together, built only from `PRODUCT.md`'s facts. **Placeholder** until the founder approves the words.
  > **Mourad is one senior team in Cairo, with three arms.** Labs explores in the open: software, design and hardware. What it learns feeds Studio, which builds for clients, and Robotics, our concept work on machines that finish building interiors. Studio's client work pays for Labs, so the exploring keeps going.
- **Type:** one size for both voices, `clamp(1.75rem, 1.1rem + 2.2vw, 2.75rem)`, line-height 1.18, tracking -0.01em; the claim Geist 600 Warm Paper Ink, the explanation Instrument Serif 400 Soft Ink. Max width 22em (about two thirds of the measure at the largest size). `text-wrap: pretty`.
- **Layout:** left edge of the measure at every width; heading "What Mourad is" visually hidden.

## 2. How the arms connect

- **Says:** heading "How the arms connect" (Instrument Serif, 2rem, visible: the diagram needs naming). Three nodes, **Labs, Studio, Robotics**, in the arm names' type (Instrument Serif 400, 2.5rem at ≥ 700 px, 2rem below). Three edges, each with one Geist Mono caption (0.8125rem, Soft Ink):
  - Labs → Studio, "explorations feed"
  - Labs → Robotics, "explorations feed"
  - Studio → Labs, "revenue funds"
- **Geometry:** a triangle in a 720 × 300 viewBox scaled uniformly (so 45° stays 45°), max 720 px wide, left-aligned: Labs' dot at the top centre, Studio's bottom left, Robotics' bottom right. Every edge is a 45° line (the line-language rule, `09-the-works.md` section 3). The Labs–Studio pair runs either side of the line between their dots, 18 units off it, so both edges meet their nodes and read as two directions (impeccable critique, prompt 10). Max 880 px wide. Arrowheads are two 6-unit strokes. Lines 1 px (non-scaling) in Quiet Ink.
- **Light:** each node carries its arm's accent as a 6 px dot only, at rest and always. Nothing else is coloured.
- **Behaviour:** a static SVG, server-rendered; the labels are HTML placed over it by percentage. On first view (the page reveal, below), light travels each edge once: a 40-unit segment of Lamp Paper moves along the line (`stroke-dashoffset`, CSS). Labs → Studio and Labs → Robotics 0–700 ms; Studio → Labs 500–1200 ms; `--ease-in-out`. Then the lines are as at rest.
- **Stop motion / reduced motion:** no travel. A stop pressed mid-travel ends it at once.
- **Accessibility:** the SVG is `aria-hidden`; the relations are a real list for assistive technology (`<ul class="srOnly">`: "Labs explorations feed Studio." …).
- **Below 700 px:** the same triangle at full width (342 px at 390, scale 0.475). The captions would cross the lines there, so they hide and the relations list (screen-reader text at wider widths) shows under the figure as a legend in Geist Mono, Soft Ink.

## 3. Latest from all three (hidden)

- **Plumbing only.** `packages/content` (`@mourad/content`): MDX items with a zod schema (`arm`, `title`, `date`, `summary`, `href`), a build-time read of the three newest across arms.
- **Shows only with at least 3 real items.** Today there are none, so the section does not render and the build logs why ("latest: 0 items, needs 3; section hidden"). No fake items anywhere, not even in development; the unit test uses a fixture in `__fixtures__`.
- **When it shows** (designed now, so it is not improvised later): heading "Latest from all three"; three rows, each a link: date (Geist Mono, Soft Ink), title (Instrument Serif 1.75rem), summary (Geist, Soft Ink), arm dot and host with ↗. Rows separated by space, not rules.

## 4. Founder note

- **Says:** a short first-person note under the founder's name. **Placeholder** until he writes it. Describes the team as senior people, with no headcount.
  > I started Mourad so one senior team could do three kinds of work and let each sharpen the others. Labs is where we explore in the open. Studio is where we build for clients, and it pays for Labs. Robotics is where we take on a hard problem in construction: finishing interiors once the structure is up. It is early, so we show it as concept work until we have something measured. If any of this is close to what you are building, write to us.
- **A letter, not a testimonial card:** heading "A note from the founder" (visually hidden), the note in Instrument Serif 400, `clamp(1.375rem, 1.1rem + 0.8vw, 1.75rem)`, line-height 1.4, Warm Paper Ink, max 34em; the signature under it in Geist Mono 0.8125rem: "Mohamed Mourad" (Warm Paper Ink), then "Founder, Cairo" (Soft Ink). No portrait, no quote marks, no box.
- **Layout:** starts at the measure's left edge; at ≥ 1024 px it is indented to the second column of a 12-column grid (one column in), so it reads as a letter set into the page.

## 5. Section reveals

- **What:** each section's content fades in when it first enters, **from a visible state**: opacity 0.7 → 1 (Soft Ink stays at 5.25:1 throughout, so text never drops below AA) and 12 px → 0 over 700 ms on `--ease-out`. One IntersectionObserver for the whole page (threshold 0.15), no scroll library. It plays once per element.
- **Only with script:** an inline boot script sets `data-reveal` on `<html>` before paint. Without script, or if the observer has not started 4 s later, everything shows in place.
- **Reduced motion and Stop motion:** everything in place at once. The page's motion state is mirrored on `<html data-page-motion>` (set before paint from the stored choice, and live by the Stop motion control), and CSS turns reveals and the diagram's travel off when it is not "playing".

## 6. Skip links and landmarks

- Skip links, first in the tab order: "Skip to the three arms" (`#arms`) and "Skip to contact" (`#footer-contact`).
- Landmarks: `main` (the hero and the sections), each section with `aria-labelledby`, then `footer` (contentinfo) outside `main`. On the inner pages, the compact masthead is the `header` (banner).

## States and accessibility notes

- Contrast: Soft Ink on Wall Black 9.8:1; Quiet Ink 5.9:1 (lines only, and the diagram's lines are not text).
- Focus: the default double ring on every link. No section content is focusable except links.
- 200% text: the statement and note reflow; the diagram's labels grow while the lines stay, so the captions wrap (max 10ch) and the node labels sit outside the lines.
