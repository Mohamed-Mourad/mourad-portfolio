# morad.com — hero revision

Status: **in build** (22 Nov 2026). This file supersedes the parts of `01-design-spec.md` and `02-motion-spec.md` it touches: section 6 (arm cards), the card rows of the micro-interaction table, the gels, and the pointer behavior of the wordmark. Everything else in those files stands.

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
│ ● labs.morad.com                       ↗ │  meta row
│                                          │
│ Labs                                     │  arm name
│ Open-source work, design and product     │  one line on what the arm does
│ explorations, hardware experiments.      │
│                                          │
│ ║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║ │  creature slot: a quiet patch of the
│ ║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║ │  wordmark's striations, until a
│ ¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦ │  creature lives here
└──────────────────────────────────────────┘
```

| Part | Value |
| --- | --- |
| Card | `--bg-1` on `--bg-0`, radius 0, padding 24 px (16 px on phones), 1 px inset top highlight (`--paper` at 10%). The whole card is one link |
| Meta row | 6 px accent dot, 8 px gap, subdomain in Geist Mono 400, 13 px, `--ink`; ↗ at the right in Geist Sans 500, 14 px |
| Arm name | Instrument Serif 400, 56 px at 1280 and up, 44 px at 1024, 40 px at 768, 36 px on phones; line height 1; tracking −0.02em; `--ink`. 20 px under the meta row |
| Line | Geist Sans 400, 15 px / 1.45 (14 px on phones), `--ink-soft`, max 34ch, `text-wrap: balance`. 12 px under the name. Placeholder copy, marked in code, built only from `CLAUDE.md` and `PRODUCT.md` |
| Creature slot | `data-creature-slot="labs\|studio\|robotics"`, `aria-hidden`. 132 px tall at 1024 and up, 112 px at 768; on phones a column 88 px wide at the right of the text. Filled with the wordmark's bars at 0.14 opacity, fading out toward the bottom. 24 px under the line |
| Accessible name | Read from the content, with a visually hidden "Enter " before the arm name: "labs.morad.com, Enter Labs, Open-source work…" |

**Copy (placeholder):**

- Labs: "Open-source work, design and product explorations, hardware experiments."
- Studio: "Client work: products, AI systems and internal systems."
- Robotics: "Construction robotics for interior finishing, after the building skeleton is complete."

### Grid and alignment

- Three columns from 700 px up. Column gap 48 px at 1280 and up, 40 px below. The gap is wide because each card's hover border lives in it.
- The three cards share row tracks through CSS subgrid (meta, name, line, slot), so names, lines and slots align across cards whatever the copy length.
- Phones: one column, 36 px between cards.
- Peek at the fold: 184 px at 1280 and up, 168 px below. It shows the meta row, the name and the line.

### States

| State | What changes |
| --- | --- |
| Rest | As drawn. No color except the dot |
| Hover (fine pointer) | The grid border (section B). The slot's bars rise from 0.14 to 0.24 over 240 ms `--ease-out`, 200 ms out. The ↗ nudges `translate(2px, −2px)`, 160 ms in, 200 ms out. The light in the name takes 25% of the arm's accent over 400 ms. Nothing lifts, nothing fills |
| Focus-visible | The same grid, shown at once, plus a 2 px solid accent outline at the card's edge. The slot and the name's light change instantly |
| Pressed | The grid pulses one level up for 120 ms. No scale |
| Leaving (after click) | The handoff curtain from `02-motion-spec.md`, opening from the card's square edge |

---

## B. The contribution-grid border

Two rows of small square cells trace the card's perimeter, just outside its edge, like a contributions grid bent into a frame.

### Geometry

| | Value |
| --- | --- |
| Cell | 5 × 5 CSS px, square, no radius |
| Gap | 2 px (pitch 7 px, exact; cells are snapped to device pixels) |
| Rows | 2 |
| Distance from the card edge | At least 2 px and under 6 px. The pitch is never stretched: the ring is laid out on a whole-cell lattice centered on the card, so the corners are always whole 2 × 2 blocks and there are no half cells. The leftover of the division goes into the distance from the edge |
| Extent | 12 px of cells, so the border needs about 17 px of clear space around each card |

A 405 × 330 px card has a ring of 63 × 53 cells: 448 cells.

### Levels

Five levels, 0 to 4, drawn in the arm's accent at an opacity per level.

| Level | 0 | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- | --- |
| Share of cells | 34% | 30% | 22% | 10% | 4% |
| Labs `#2f6bff` | 0 | 0.12 | 0.26 | 0.44 | 0.68 |
| Studio `#ff6a4d` | 0 | 0.09 | 0.19 | 0.33 | 0.52 |
| Robotics `#ffd21f` | 0 | 0.06 | 0.13 | 0.23 | 0.36 |

The three ramps are chosen for roughly equal brightness, not equal opacity: blue is the darkest of the three colors and yellow by far the lightest. (These are the starting values; the final tuned values are recorded at the end of this file.)

### Behavior

| Moment | Value |
| --- | --- |
| Idle shimmer | Each cell takes a new level every 600 to 1400 ms (its own fixed interval). Levels come from a smooth noise field sampled along the perimeter, drifting at about 40 px/s, so neighbors agree and patterns travel. The share table above is enforced by ranking the noise, so level 4 stays rare |
| Crossfade | A cell moves to its new level over about 250 ms (exponential ease-out, time constant 85 ms). A cell changes at most 1.7 times a second, by one or two levels of a low-opacity color, so nothing flashes (WCAG 2.3.1) |
| Enter | A ripple from the point on the perimeter nearest to where the pointer came in. It runs both ways around the card and meets on the far side: each cell starts after `distance / half-perimeter × 300 ms` and fades up over 140 ms, with the wavefront one level brighter. Complete at 440 ms, then idle shimmer |
| Leave | All cells fade to 0 over 200 ms (`--ease-out`) |
| Press | One level up across the grid for 120 ms, then back over 160 ms |
| Keyboard focus | The grid appears at once in its idle state (no ripple: keyboard actions are not animated) and shimmers while focused |
| Touch | When a card is first at least 60% in view, one ripple from its top-left corner, then the grid holds still at levels 0 and 1. A tap runs the press pulse |
| Reduced motion | No ripple, no shimmer. A fixed grid fades in over 160 ms on hover and focus, and out over 160 ms |

### Implementation

- One `<canvas>` per card, a sibling of the link inside the list item, `aria-hidden`, `pointer-events: none`, sized for the device pixel ratio (capped at 2).
- No DOM nodes per cell. One `fillRect` per lit cell, with `globalAlpha`.
- One shared `requestAnimationFrame` loop for all three grids. It runs only while a grid is visible or fading, and stops otherwise. Idle CPU is zero when nothing is hovered.
- Budget: under 1 ms of script per frame for all grids together, measured in Phase gates.
- Loaded after idle in its own small chunk. Without JavaScript the cards are plain links with a CSS hover (the slot brightens, the arrow nudges) and the standard focus ring.

---

## C. One idea: the name answers the pointer

Gate (`find-animation-opportunities`): frequency is once or a few times a visit; purpose is **explanation** of the page's one idea (the name is light, and light responds); it stays inside budget; it is decoration on a marketing surface, not on data. It passes. Everything else that moved in the name is removed.

| | Value |
| --- | --- |
| What | Within a soft radius around the pointer, the bars of light in the name brighten and thicken slightly, like light through reeds when something passes behind them |
| Radius | Gaussian, sigma 150 px (visible to about 260 px) |
| Brightness | Up to +30% at the center |
| Thickness | The lit part of each bar grows from 43% to 55% of the period at the center |
| Follow | Position smoothed with `1 − exp(−6·dt)` per frame, X and Y independently |
| Presence | The effect fades in over about 300 ms when the pointer moves, and out when it leaves the window |
| Cost when still | Zero. The scene draws on demand and stops when the pointer stops |
| Touch, reduced motion | Not present. They get the still |

**Removed from the first build so nothing competes:** the idle shimmer in the bars, the lamp that brightened whole letters near the pointer, the inner-edge lighting that swapped sides with the pointer (the edge is now lit from one fixed direction), the lean of the falling light, the three gels behind the cards, the card lift, fill, tilt and text swap. The light in the name still takes an arm's color while that arm is awake, at 25% (was 35%).

---

## D. Placeholder marking

- The dashed outlines are deleted.
- `data-placeholder` stays on every placeholder element, with a short label as its value, for tracking.
- In development only, a small fixed badge in the bottom-left corner reads "Placeholder copy · N items". On hover or focus it lists the items. It is not rendered in production builds.
- `CLAUDE.md` rule 1 is updated to describe this.

---

## Tuned away from the brief

Recorded after the build, with reasons. See the end of the Phase report and the final section of this file.
