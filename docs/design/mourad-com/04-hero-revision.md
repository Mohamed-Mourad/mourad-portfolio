# mourad.com — hero revision

Status: **built and reviewed** (22 Nov 2026). The values below are the ones in the code. This file supersedes the parts of `01-design-spec.md` and `02-motion-spec.md` it touches: section 6 (arm cards), the card rows of the micro-interaction table, the gels, and the pointer behavior of the wordmark. Everything else in those files stands.

**Why.** The founder's review of the first build, which is correct on all four points:

1. The arm cards read as generated filler: a device-style frame around a line diagram tagged "Sample". They promise content that does not exist.
2. The card hover is a solid, fully saturated ring. It glares.
3. The hero is a collection of parts. Its strongest element, the striated name, should be the one idea.
4. The dashed development outlines make the page look broken in every screenshot.

**Skills that informed this file:** `frontend-design` (structure must carry information; spend boldness in one place), `impeccable` `shape` in pinned mode (brief below; the direction contract's thesis is unchanged), `emil-design-eng` and `animate` (gate, curves, durations, press feedback, hover gating), `choreograph` (the ripple as one gesture; what stays still), `find-animation-opportunities` (the gate for the wordmark interaction, section C), `animation-performance` (budgets, section B).

## Brief

- **The one idea:** light through a slit. The name is striated light. The same material, and only that material, appears everywhere else it is needed: falling under the name, and as a quiet patch in each card.
- **The cards are doors, not screens.** They say where you are going in type. They show nothing they do not have.
- **Color has one job:** an arm wakes up when you approach it. At rest the page has three 6 px dots of color and nothing else.

---

## A. Arm cards: type-led doors

**Removed:** the shell and bezel, the three drawn visuals, the "Sample" and "Concept" tags, the accent fill, the subdomain swap, the hover lift, the Robotics tilt, the gels behind the cards.

### Anatomy

```
┌──────────────────────────────────────────┐
│ Labs                                     │  arm name
│ Open-source work, design and product     │  one line on what the arm does
│ explorations, hardware experiments.      │
│ ● labs.mourad.com ↗                       │  where the door leads
│     ¦            ¦               ¦       │
│     ¦¦           ¦¦              ¦¦      │  creature slot: empty until a creature
│     ║║║          ║║║║            ║║║     │  lives here. The light that falls from
└─────║║║──────────║║║║────────────║║║─────┘  the name through this card gathers at
      ¦¦¦          ¦¦¦¦            ¦¦¦        its foot and carries on a little below
```

The card leads with its name. A small labeled row above a heading (an eyebrow) is the most recognizable generated-card pattern, so the subdomain row sits last, where it also reads in the natural order: what it is, what it does, where it goes.

| Part | Value |
| --- | --- |
| Card | `--bg-1` on `--bg-0`, radius 0, padding 24 px (16 px on phones), 1 px inset top highlight (`--paper` at 10%). The whole card is one link |
| Subdomain row | The last line of text, 16 px under the line (12 px on phones): 6 px accent dot, 8 px gap, subdomain in Geist Mono 400, 13 px, `--ink`, then ↗ in Geist Sans 500, 14 px |
| Arm name | Instrument Serif 400, 56 px at 1280 and up, 44 px at 1024, 40 px when stacked, 36 px on phones; line height 1; tracking −0.02em; `--ink`. It is the first thing in the card |
| Line | Geist Sans 400, 15 px / 1.45 (14 px on phones), `--ink-soft`, max 34ch, `text-wrap: balance`. 12 px under the name. Placeholder copy, marked in code, built only from `CLAUDE.md` and `PRODUCT.md` |
| Creature slot | `data-creature-slot="labs\|studio\|robotics"`, `aria-hidden`, empty. Room kept at the foot of the card: 132 px at 1024 and up, 88 px when stacked, 64 px on phones |
| The card's light | Not in the slot but through the whole card (`.card::before`), so it never stops at a box edge. The wordmark's bars (bright lines, clear gaps) masked by the same letter-stem gradient the falling light uses, shifted to the card's place under the name: each card shows the columns that actually cross it, and the three differ. It is faint through the text (16% of its strength), gathers over the slot, is full at the card's foot, and carries on 28 px below the card before fading out. Opacity 0.22 at rest (0.14 stacked) |
| Accessible name | Read from the content, with visually hidden words: "Enter Labs, Open-source work…, labs.mourad.com" |

**Copy (placeholder):**

- Labs: "Open-source work, design and product explorations, hardware experiments."
- Studio: "Client work: products, AI systems and internal systems."
- Robotics: "Construction robotics for interior finishing, after the building skeleton is complete."

### Grid and alignment

- Three columns from 1024 px up. Column gap 48 px at 1280 and up, 40 px at 1024. The gap is wide because each card's hover border lives in it.
- The three cards share row tracks through CSS subgrid (name, line, subdomain, slot), so names, lines and slots align across cards whatever the copy length. Measured: the four row tops are identical across the three cards at 1440, 1280 and 1024.
- Below 1024 px the doors stack, one per row, 40 px apart, and 48 px apart on phones: closer than that, with every touch border lit, neighboring rings read as one band. The phone gutter is 24 px so a border clears the screen edge. Three columns there would be too narrow to hold a subdomain on one line.
- Peek at the fold: 184 px at 1280 and up, 196 px at 1024, 328 px when stacked, 316 px on phones, so the first screen shows the first door and the second's subdomain and name, with the fold falling between rows of text and never through one.

### States

| State | What changes |
| --- | --- |
| Rest | As drawn. No color except the dot |
| Hover (fine pointer) | The grid border (section B). The card's light rises from 0.22 to 0.4 (0.14 to 0.3 when stacked) and takes 30% of the arm's accent, over 240 ms `--ease-out`, 200 ms out. The ↗ nudges `translate(2px, −2px)`, 160 ms in, 200 ms out. The name's light does not change: it stays paper-white. Nothing lifts, nothing fills |
| Focus-visible | The same grid, shown at once, plus a 2 px solid accent outline at the card's edge. The card's light changes instantly |
| Pressed | The grid pulses one level up for 120 ms. In CSS, with no script needed: a 1 px inset line in the accent and a brighter light in the card. No scale |
| Leaving (after click) | The handoff curtain from `02-motion-spec.md`, opening from the card's square edge. It is not a field of color: it is the bare wall with the name's columns of light on it (the same stems and bars), in the arm's color at 62%. If the navigation does not commit it clears after 1.2 s |

---

## B. The contribution-grid border

Two rows of small square cells trace the card's perimeter, just outside its edge, like a contributions grid bent into a frame.

### Geometry

| | Value |
| --- | --- |
| Cell | 5 × 5 CSS px, square, no radius |
| Gap | 2 px (pitch 7 px, exact; cells are snapped to device pixels) |
| Rows | 2 |
| Distance from the card edge | At least 2 px and under 6 px. The canvas is snapped to whole device pixels of the page, so the cells stay crisp when a card sits at a fractional position. The pitch is never stretched: the ring is laid out on a whole-cell lattice centered on the card, so the corners are always whole 2 × 2 blocks and there are no half cells. The leftover of the division goes into the distance from the edge |
| Extent | 12 px of cells, so the border needs about 17 px of clear space around each card |

A 405 × 328 px card has a ring of 63 × 52 cells: 444 cells.

### Levels

Five levels, 0 to 4, drawn in the arm's accent at an opacity per level.

| Level | 0 | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- | --- |
| Share of cells | 34% | 30% | 22% | 10% | 4% |
| Labs `#2f6bff` | 0.07 | 0.16 | 0.30 | 0.48 | 0.72 |
| Studio `#ff6a4d` | 0.05 | 0.11 | 0.20 | 0.33 | 0.52 |
| Robotics `#ffd21f` | 0.06 | 0.11 | 0.17 | 0.25 | 0.36 |

The three ramps are chosen for roughly equal brightness, not equal opacity: blue is the darkest of the three colors and yellow by far the lightest. Level 0 is a faint cell, not an empty one, so the border reads as one continuous frame. Robotics draws levels 0 to 2 in amber (`--robotics-dim`, `#ffb41f`), because yellow turns olive at low opacity on a dark ground.

### Behavior

| Moment | Value |
| --- | --- |
| Idle shimmer | Each cell takes a new level every 600 to 1400 ms (its own fixed interval). Levels come from a smooth noise field sampled along the perimeter, drifting at about 40 px/s, so neighbors agree and patterns travel. The share table above is enforced by ranking the noise, so level 4 stays rare |
| Crossfade | A cell moves to its new level over about 250 ms (exponential ease-out, time constant 85 ms). A cell changes at most 1.7 times a second, by one or two levels of a low-opacity color, so nothing flashes (WCAG 2.3.1) |
| Enter | A ripple from the point on the perimeter nearest to where the pointer came in. It runs both ways around the card and meets on the far side: each cell starts after `distance / half-perimeter × 300 ms` and fades up over 140 ms, with the wavefront one level brighter for a further 140 ms. Every cell is lit by 440 ms and the wavefront has settled by 580 ms, then idle shimmer. Coming back while the grid is still fading out carries on from what is on screen |
| Leave | All cells fade to 0 over 200 ms, quick at first and slow at the end (a quadratic ease-out) |
| Press | One level up across the grid for 120 ms, then back over 160 ms |
| Keyboard focus | The grid appears at once in its idle state and leaves at once (no ripple, no fade: keyboard actions are not animated). It shimmers while focused |
| Rest | After 5 s with no pointer movement over the card, or 5 s of focus, the shimmer holds still and the loop stops; moving the pointer resumes it (WCAG 2.2.2). A grid that is off screen is not drawn |
| Touch | When a card is first at least 60% in view, one ripple from its top-left corner, then the grid holds still at levels 0 and 1. A tap runs the press pulse |
| Reduced motion | No ripple, no shimmer. A fixed grid fades in over 160 ms on hover, appears at once on focus, and fades out over 160 ms. On touch it is simply present, at levels 0 and 1 |

### Implementation

- One `<canvas>` per card, a sibling of the link inside the list item, `aria-hidden`, `pointer-events: none`, sized for the device pixel ratio (capped at 3).
- No DOM nodes per cell. One `fillRect` per lit cell, with `globalAlpha`.
- One shared `requestAnimationFrame` loop for all three grids. It runs only while a grid is visible or fading, and stops otherwise. Idle CPU is zero when nothing is hovered.
- Budget: under 1 ms of script per frame for all grids together. Measured on the production build with one card hovered: 0.18 to 0.21 ms per frame on average, 0.8 ms worst. At rest: 0 animation frames requested and 0.0 ms of script over 5 s.
- Loaded after idle in its own small chunk. Without JavaScript the cards are plain links with a CSS hover (the card's light brightens and warms, the arrow nudges), a CSS press state, and the 2 px accent focus outline.

---

## C. One idea: the name answers the pointer

Gate (`find-animation-opportunities`): frequency is once or a few times a visit; purpose is **explanation** of the page's one idea (the name is light, and light responds); it stays inside budget; it is decoration on a marketing surface, not on data. It passes. Everything else that moved in the name is removed.

| | Value |
| --- | --- |
| What | Within a soft radius around the pointer, the bars of light in the name brighten and thicken slightly, like light through reeds when something passes behind them |
| Radius | Gaussian, sigma 150 px (visible to about 260 px). Shown in `screens/after-1440-pointer-on-name.png` |
| Brightness | Up to +30% at the center |
| Thickness | The lit part of each bar grows from 43% to 55% of the period at the center |
| Follow | Position smoothed with `1 − exp(−6·dt)` per frame, X and Y independently |
| Presence | The effect fades in over about 300 ms when the pointer moves, and out when it leaves the window |
| Cost when still | Zero. The scene draws on demand and stops when the pointer stops |
| Touch, reduced motion | Not present. They get the still |

**Removed from the first build so nothing competes:** the idle shimmer in the bars, the lamp that brightened whole letters near the pointer, the inner-edge lighting that swapped sides with the pointer (the edge is now lit from one fixed direction), the lean of the falling light, the three gels behind the cards, the card lift, fill, tilt and text swap. The name's light no longer takes an arm's color at all: recoloring a 450 px name was the largest color event on the page and a second response competing with the first. Color now lives only in an arm's dot, its grid border and its own card.

**Also removed: Lenis and ScrollTrigger.** Both run a loop every frame for as long as the page is open, which made "zero cost when the cursor is still" impossible. The page scrolls about 230 px, and the hero's exit is two values mapped from the scroll position in a passive listener. Smooth scrolling returns when a page is long enough to need it.

---

## D. Placeholder marking

- The dashed outlines are deleted.
- `data-placeholder` stays on every placeholder element, with a short label as its value, for tracking.
- In development only, a small fixed badge near the bottom-left corner reads "Placeholder copy · N items". It is a `<details>` element: click, tap or Enter lists the items. Its module is only loaded when `NODE_ENV` is development, so neither its script nor its styles are in a production build.
- `CLAUDE.md` rule 1 is updated to describe this.

---

## Tuned away from the brief

| The brief said | Built | Why |
| --- | --- | --- |
| Level 0 at about 0 opacity | 0.07 / 0.05 / 0.06 (Labs / Studio / Robotics) | With a third of the cells invisible the border read as a broken, moth-eaten line. A faint level 0, like an empty day on a contributions grid, makes it one continuous frame |
| Levels at 0.10, 0.22, 0.38, 0.60 for every arm | Three ramps: Labs up to 0.72, Studio up to 0.52, Robotics up to 0.36 | Equal opacity is not equal brightness. Blue is dark and needs more; yellow glares and needs less |
| Robotics in `#ffd21f` at every level | Levels 0 to 2 in amber `#ffb41f`, levels 3 and 4 in `#ffd21f` | Yellow at low opacity on near-black turns olive and the frame disappears |
| Focus: grid plus a 1 px accent outline | Grid plus a 2 px accent outline | WCAG 2.2 Focus Appearance (2.4.13) asks for a 2 px perimeter. Contrast against the page: 4.35 (Labs), 6.91 (Studio), 13.49 (Robotics) |
| Ripple completes in 350 to 450 ms | Every cell lit by 440 ms; the brighter wavefront settles by 580 ms | The settle is what makes the ripple read as one gesture rather than a switch |
| Leave: 200 ms fade | 200 ms from the pointer, instant from the keyboard | Keyboard actions are never animated on this site |
| Idle shimmer for as long as the card is hovered | It rests after 5 s without pointer movement | WCAG 2.2.2: nothing moves on its own for more than five seconds |
| Three cards on one baseline at every breakpoint | Three columns from 1024 up; stacked rows below | At 768 a column is 208 px, too narrow for "robotics.mourad.com" on one line. Stacked rows share one internal grid |
| Creature slot filled with a quiet patch of striations | The columns of light that fall from the name through that card, with no box | A rectangle of striations read as an image that failed to load. This is the same material, placed where it actually falls, and different in each card |
| Wordmark tint on card hover (carried over from the first build) | Removed | It broke "one idea": the whole name changing hue competed with the pointer response and the grid, and rose and khaki looked cheap |
| Card order: subdomain row, name, line (first pass of this revision) | Name, line, subdomain row | A labeled row above a heading is the generated-card eyebrow. The finish review flagged it |
| Creature slot filled with striations inside its own area (first pass) | The light runs through the whole card and 28 px past its foot; the slot is empty room | Bars that stop dead on the card's edge read as bars standing on a floor, not light passing through |
| Handoff curtain in the arm's full color (first build) | The bare wall with the name's columns of light in the arm's color, clears after 1.2 s | A full-screen flat color was the harsh ring again at a larger size, and the only frame on the page with no light in it |
| Smooth scroll and scroll-linked exit with Lenis and ScrollTrigger (first build) | A passive scroll listener | Idle CPU must be zero. Both libraries run every frame |
