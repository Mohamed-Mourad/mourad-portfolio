# 18 · How a Studio commission works: the four drawings

Status: plan, 5 Dec 2026. Nothing built yet. Founder's brief, verbatim intent:

> Draw four fine line artworks, one for each step, all hidden by default. Hovering over a step draws its art (not shows, draws), when arriving at the step from outside the flow. Moving the mouse from one step to another morphs the drawing into abstract lines; the lines move to the hovered step and draw its art from the same lines.

The second idea, putting "Start a project" back as a button that opens a form with a typewriter drawn under it, is a separate spec (19). This one leaves room for it: the button returns to the commission header, right-aligned, where it was before 5 Dec 2026.

---

## 0. The idea in one sentence

One length of line. It is drawn as the step you point at, and when you move to another step, that same line comes undone, travels along the rail and is redrawn as the next step's drawing. Nothing is swapped and nothing is faded: there is only ever one line on the screen.

That sentence is the test for every decision below. If a choice would show two drawings at once, or a drawing that appears without being drawn, it is wrong.

---

## 1. What is drawn

### 1.1 Art direction (shared by all four)

- **Monoline.** One stroke weight, 1.25 CSS px, round caps and joins, no fills, no hatching, no shading. The line is the whole picture.
- **Colour.** Ink Soft `#b9b8b2`: the colour of the cutaway drawing directly above this block, so the two read as one hand.
- **Projection.** The cutaway's isometric (30°), so the objects look like things lifted out of those rooms.
- **Hand, not CAD.** Slightly loose, as in the cutaway: lines that nearly meet, a pen that lifts. Not ruler-perfect geometry.
- **Never:** people or hands, readable text or numbers, screens showing an interface (CLAUDE.md rule 1: no fake UI), logos, the controller keyboard.
- **Budget.** 12 to 28 pen strokes per drawing. Fewer is better: every stroke has to earn its place in a 1-second drawing.

### 1.2 Subjects (founder to confirm; each is the step's own sentence, drawn literally)

| Step | Sentence on the page | Recommended drawing | Alternative |
| --- | --- | --- | --- |
| 01 Brief | Tell us the problem, who it is for and when it matters. | An open notebook with a pen lying across it, three wavy lines of "handwriting" (scribble, no letters). | A single index card pinned to a board. |
| 02 Proposal | Scope, price and plan, agreed in writing before work starts. | Two sheets, slightly fanned, a signature flourish on a line on the top one, a fountain pen beside it. | A folded letter half out of its envelope. |
| 03 Build | In milestones, each one ending in working software you can use. | Three blocks stacked like steps, a fourth being lowered onto them by a small hook on a cable. | The cutaway's 3D printer, mid-print. |
| 04 Launch | We hand over the code and the docs, then support it if you want us to. | A key on a ring resting on a folded manual: a turnkey handover, the code (the key) and the docs (the manual) are yours. **Chosen by the founder, 5 Dec 2026.** | A small rocket clearing its stand. |

The four share one scale (a notebook and a key should look like they sit on the same desk) and one ground line: every drawing stands on the bottom edge of its art box, as if on a shelf.

### 1.3 Pen order

Each drawing is authored in the order a person would sketch it: the big outline first, then the parts, then the small details last (the scribble, the signature, the key's teeth). Pen order is data (section 4.2), not something the engine guesses, because the order is what makes it read as drawing rather than appearing.

---

## 2. Where it lives

### 2.1 Layout (1024 px and up)

```
How a Studio commission works                                   [Start a project]   ← spec 19

┌ art box ──────────┐┌ art box ──────────┐┌ art box ──────────┐┌ art box ──────────┐  ← the art band, 160 px
│                   ││                   ││                   ││                   │    one canvas across all four
└───────────────────┘└───────────────────┘└───────────────────┘└───────────────────┘
01                    02                    03                    04
│                     │                     │                     │
━━━━━━━━━━━━━━━━━━━━━━▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  ← the rail
Brief                 Proposal              Build                 Launch
Tell us the problem…  Scope, price and…     In milestones…        We hand over…
```

- **The art band** is a new first row of the steps grid, 160 px tall, between the commission header and the step numbers. The header's bottom margin drops from 48 px to 24 px, so the block grows by 136 px.
- **Each art box** is its column, less the 24 px right padding the text already has. The drawing is fitted inside (contain), bottom-aligned on the shelf line and left-aligned with the step number, so art, number, guide, rail and title share one left edge.
- **At rest the band is empty.** It reads as the space between the subheading and the rail. This is deliberate (the founder's "hidden by default"), and section 9 records the alternative if it reads as a hole.
- **One canvas** covers the whole band, across all four columns, because the line has to travel between them. It is `aria-hidden`, has `pointer-events: none`, and sits inside the list so it scrolls with it.

### 2.2 Below 1024 px, touch, and no hover

The drawings are a pointer interaction: they exist only where `(hover: hover) and (pointer: fine)` matches and the steps are in their four-column layout (1024 px and up). Everywhere else the band is not reserved and the block is exactly as it is today. On tablets and phones nothing is hidden and nothing is missing: the text says everything. (Founder question 2 offers the alternative.)

### 2.3 The rail follows the pointer

Today step 02 is the focal step: its rail segment, guide, number and title are lit in Studio coral. With the drawings:

- **At rest,** Proposal stays focal, as now.
- **While a step is pointed at,** the focal treatment moves to that step (160 ms, `--ease-out`, CSS only). This is the confirmation the pointer landed; the drawing is the reward that follows.
- **On leaving the steps,** the focal treatment returns to Proposal.

---

## 3. The motion

### 3.1 States

One line, in one of these states. Every transition below starts from wherever the line is when it is called (section 3.5), so this is a state machine, not a set of canned animations.

| State | What is on the canvas |
| --- | --- |
| **Empty** | Nothing. |
| **Drawing *k*** | Step *k*'s strokes appearing in pen order. |
| **Shown *k*** | Step *k*'s drawing, complete, still. |
| **Unravelling** | The drawing letting go of its shape: each stroke smooths and straightens from its ends inward, like a thread being pulled. |
| **Travelling** | The strokes as a loose skein of near-parallel lines with a slow wave through them, moving along the band to the target column. The tail lags the head, so it stretches in the direction of travel and gathers again when it stops. |
| **Forming *k*** | The skein's lines bending into step *k*'s strokes, nearest strokes first. |
| **Erasing** | The pen running backwards: every stroke retracts towards its start. |

### 3.2 Triggers

| Event | From | To |
| --- | --- | --- |
| Pointer enters the steps (from outside) onto step *k*, and stays 60 ms | Empty, Erasing | Drawing *k* (Erasing: from what is still drawn) |
| Pointer moves onto step *j* | Drawing *k*, Shown *k*, Forming *k* | Unravelling → Travelling → Forming *j* |
| Pointer moves onto another step mid-travel | Travelling | Travelling to the new column (re-aimed, not restarted) |
| Pointer returns to the step being left, mid-unravel | Unravelling | Forming *k* (it re-forms from where it is) |
| Pointer leaves the steps, and stays out 120 ms | any | Erasing |
| Steps scroll out of view | any | Empty, instantly, with nothing drawn off-screen |

- **The hit area** is each step's whole column, art box included, so the pointer can rest on the drawing. The columns touch (no gaps in the grid), so moving along the row never crosses dead space.
- **The 60 ms dwell** stops a pointer that is just passing through on its way down the page from drawing anything.
- **The 120 ms grace** stops a small overshoot past the last column from erasing a drawing the reader is looking at.
- **Forming waits for intent.** While the pointer sweeps across several columns, the skein follows it. Forming starts only when the skein has arrived and the pointer has stayed on that column for 90 ms. A fast sweep from 01 to 04 is one journey and one drawing, not four half-drawings.

### 3.3 Timeline (desktop; every value is a token or set here, then tuned on a recording)

Draw from outside, step *k*:

| Element | Role | Starts | Duration | Motion | Relationship |
| --- | --- | --- | --- | --- | --- |
| Rail, guide, number and title of step *k* | Support | 0 ms (after the 60 ms dwell) | 160 ms | colour to focal | Lands first: it confirms the target |
| Drawing *k*, stroke 1 (the outline) | Lead | 60 ms | ∝ length, min 140 ms | the stroke draws from its start, `cubic-bezier(0.65, 0, 0.35, 1)` per stroke | — |
| Strokes 2 … *n* | Lead | each when the previous is 70% drawn | ∝ length | as above | Overlap: one hand, never two strokes starting together |
| The whole drawing | Lead | 60 ms | 900 ms total, scaled to fit | — | Durations are normalised so every drawing takes 900 ms, however many strokes it has |

Move from step *a* to step *b* (Δ = number of columns crossed):

| Element | Role | Starts | Duration | Motion | Relationship |
| --- | --- | --- | --- | --- | --- |
| Focal treatment, *a* → *b* | Support | 0 ms | 160 ms | colour | Together with the pointer, not with the line |
| Unravel | Lead | 0 ms | 240 ms | smoothing + straightening, ends first, `--ease-in-out` | — |
| Travel | Lead | at 60% of unravel (144 ms) | Δ1: 220 ms · Δ2: 320 ms · Δ3: 400 ms | translate along the band, tail lag up to 18% of the distance, wave 0.5 cycle | Overlap: it leaves before it has fully let go |
| Form *b* | Lead | at 75% of travel, plus the 90 ms intent hold | 520 ms | per stroke, lerp from the skein line to the stroke, nearest strokes first (40 ms spread, shrinking) | Overlap: the head starts drawing as the tail arrives |
| Adjacent move, total | | | about 900 ms | | Same length as a fresh draw, so both read as one tempo |

Leave the steps:

| Element | Role | Starts | Duration | Motion | Relationship |
| --- | --- | --- | --- | --- | --- |
| Focal treatment → Proposal | Support | 0 ms (after the 120 ms grace) | 160 ms | colour | — |
| Erase | Lead | 0 ms | 320 ms | every stroke retracts to its start at once, `ease-in` | Exits are simultaneous and shorter than entries: no reverse stagger |

The travel durations are hardcoded per distance, not computed: there are only three distances, and each is tuned by hand.

### 3.4 What doesn't move, and why

- **The step text.** It is the content; the drawing is about it. Titles and sentences never move or fade.
- **The rail itself.** Only its colour changes. A moving rail would compete with the moving line.
- **The art boxes.** They are invisible guides. Nothing frames the drawing.
- **The line's weight and colour.** Constant through every state, so it always reads as the same line.
- **The section.** No scroll-triggered entrance for the drawings: they appear only when asked for.

### 3.5 Interruption (the hard part, and the rule that makes it easy)

**Every transition starts from a snapshot of the line as it is now.** The engine never plays from a fixed start pose. When a new target arrives, it captures each strand's current points and current drawn extent, then tweens from that snapshot to the new target. Nothing is queued and nothing is restarted.

The cases this covers, each to be checked on a recording:

1. Leave halfway through a draw: the half-drawn strokes retract from where they are.
2. Come back halfway through an erase: drawing continues from what remains.
3. Move to another step halfway through a draw: only the drawn part unravels; the undrawn rest never appears.
4. Sweep 01 → 04 fast: one skein travels the full width, one drawing forms.
5. Sweep 01 → 03 and back to 02 mid-travel: the skein turns round mid-band.
6. Point at 02, then 03, then 02 again before 03 has formed: the forming strokes let go and re-form as 02.
7. Scroll the steps off-screen mid-anything: the line is cleared instantly; nothing animates while unseen.
8. Resize mid-anything: positions are re-measured, the current state is kept, and the line snaps to the new geometry.

### 3.6 Reduced motion and "Stop motion"

With `prefers-reduced-motion: reduce`, or with the page's motion stopped (`:root[data-page-motion]` is not `"playing"`):

- Pointing at a step fades its **finished** drawing in, 160 ms.
- Moving to another step crossfades: the old drawing out (120 ms) while the new one comes in (160 ms).
- Leaving fades it out, 120 ms.
- No drawing, no unravelling, no travel. The same dwell and grace times apply.

---

## 4. How it is built

### 4.1 The engine

- **Canvas 2D,** one canvas across the band, sized to the device pixel ratio (capped at 2). It redraws only while something is moving: the loop stops when the line is still, and an IntersectionObserver pauses everything off-screen (CLAUDE.md rule 4).
- **GSAP drives three numbers,** not the geometry: unravel *u*, travel *x*, form *f* (plus draw and erase extents). One `gsap.timeline` per transition, created with `useGSAP` and killed on cleanup, re-created from the snapshot on every new target. GSAP is already loaded by the hero (`HeroMotion`). The geometry is computed in `onUpdate` from those numbers.
- **No layout reads per frame.** Column rectangles are measured once, and again on `ResizeObserver` and after fonts load.
- **Budget:** under 2 ms of script per frame on a mid-range laptop. The work is 32 strands × 48 points, so about 1,500 points a frame.

### 4.2 The data

All four drawings are prepared at build time into one file, `apps/mourad/app/_how/commission-art.json`:

- **The same shape for every drawing.** Each drawing has exactly **S = 32 strands**, each of exactly **P = 48 points**, in pen order. A drawing with fewer strokes splits its longest strokes into consecutive strands (they abut, so the picture is unchanged), until it has 32. This is what lets any drawing turn into any other: strand *i* of one always has a partner in the next.
- **Coordinates:** integers in a 1000 × 560 box, the art box's aspect. Each strand's arc length is precomputed, for drawing speed and skein length.
- **Size:** about 25 KB raw, under 10 KB gzipped.
- **Loading:** fetched on the first `pointerenter` on the steps list, or at idle once the section is within one screen of the viewport, whichever comes first. It is not in the first-load JavaScript, so it costs nothing against the 200 KB budget (rule 3).

### 4.3 The morph, step by step

For a move from drawing *A* (at column *a*) to drawing *B* (at column *b*):

1. **Pairing.** Each strand of *A* is paired with one strand of *B*, chosen once per pair of drawings at build time so lines cross as little as possible: sort both by centroid height, then pair in order. Reverse a *B* strand if its end is nearer the *A* strand's start than its own start is, so no line has to flip end to end.
2. **The skein.** A pair's skein line is a horizontal line in the art box, stacked by the same height order 5 px apart, with a length that interpolates from the *A* strand's length to the *B* strand's. A low sine wave (amplitude 3 px, one wavelength across the box) gives it life. During travel the wave's phase moves with the travel, so it ripples along.
3. **Unravel** (*u*: 0 → 1). Each point moves from its place on *A* towards the skein line, with the strand's ends leading and its middle following (a per-point delay by distance from the ends), and a Gaussian smoothing that grows with *u*. Read on screen: the drawing's details release first, and the strokes straighten into lines.
4. **Travel** (*x*: 0 → 1). The skein translates from column *a* to column *b*. Each point's translation lags in proportion to how far it is from the head of travel, up to 18% of the distance, so the bundle stretches and then gathers.
5. **Form** (*f*: 0 → 1). Each skein line bends into its *B* strand, with a stagger by distance to its target (nearest first), and the drawn extent of strands that were only partly drawn grows to full.

One drawing's partly drawn state carries through all of this, because every strand always carries its own drawn extent (0–1) alongside its points.

### 4.4 Where the art comes from (the risky part, with a gate)

**Recommended route: generate, then trace to centre lines.**

1. Each drawing is generated as a monoline image with the same model and art direction that made the cutaway, with the cutaway attached as the style reference. White ground, black line, 2000 × 1120.
2. `scripts/commission-art/trace.py` turns it into strokes:
   - threshold, then skeletonise to a one-pixel centre line;
   - walk the skeleton into polylines and prune spurs under 6 px;
   - join polylines across junctions where the direction carries on (under 35°);
   - simplify (Ramer–Douglas–Peucker at 0.6 px), then resample to the 32 × 48 shape;
   - pen order is set by hand in a small order file per drawing, because pen order is a design decision.
3. The script writes the JSON and a contact sheet: each drawing in its final strokes, plus a strip of frames of it being drawn.

**Gate:** do Proposal first, all the way to a recording of it drawing in the browser. If the traced line looks mechanical, or the strokes break where a hand wouldn't, stop and switch routes. Do not do four before one is right.

**Fallback route:** the four drawings are drawn by hand as stroke paths (Figma or any vector tool: open paths only, no outlines, no fills), in pen order, and the same script resamples them. This is the route to take if an illustrator is commissioned. It is the cleanest source of all.

---

## 5. Accessibility

- The drawings are decoration. The canvas is `aria-hidden`, and nothing in the drawings is anywhere else unsaid: each step's title and sentence already say it.
- Nothing becomes focusable. Keyboard users get the text, exactly as now. The focal treatment does not move with focus, because the steps are not focusable.
- No flashing, nothing loops, nothing moves unless pointed at, and it stops when the pointer leaves (WCAG 2.2.2 does not apply, and the Stop motion control still governs it).
- Contrast: decorative graphics are exempt, but Ink Soft on the page background is about 10:1 regardless.

---

## 6. Performance

- First load: unchanged. The engine and data load on intent.
- Engine: target under 4 KB gzipped (plus GSAP, already on the page).
- Data: under 10 KB gzipped.
- Runtime: 0 ms when still; under 2 ms of script per frame while moving; paused off-screen.

---

## 7. Build order

1. **Founder picks** the four subjects (section 1.2) and answers section 9.
2. **Proposal art**, generated and traced. Contact sheet to the founder.
3. **Engine with one drawing:** draw, shown and erase, plus interruption cases 1, 2 and 7. Recording to the founder. **This is the gate:** if drawing one picture doesn't feel like a hand drawing, nothing else matters yet.
4. **The other three drawings**, through the same pipeline.
5. **The morph:** unravel, travel and form, then interruption cases 3 to 6 and 8. Recordings of 01 → 02, 01 → 04 and the fast sweep.
6. **Reduced motion and Stop motion, the band layout,** and the rail following the pointer.
7. **Review gates:** `review-animations`, `web-design-guidelines`, and Impeccable's `critique`, `audit` and `polish`. Then frame-by-frame review of the recordings.

## 8. Feel check (what cannot be judged from code)

- **The first stroke.** Scrub the first 150 ms of a fresh draw: it must read as a pen touching down, not a line growing. If it reads as growing, the per-stroke ease is wrong.
- **The release.** Scrub the first 240 ms of a move: the drawing must let go (details first), not melt or shrink.
- **The arrival.** Scrub the moment the skein stops: the tail must gather and the head must already be drawing. If there is a pause between travel and form, it reads as a queue; overlap more.
- **The fiftieth sweep.** Point along the row repeatedly, fast. If it ever feels like it is in the way, cut the travel durations before anything else.

## 9. Founder questions

1. **The four subjects** (section 1.2): the recommended drawings, the alternatives, or your own.
2. **Phones and tablets.** Recommended: no drawings there (section 2.2). The alternative is that each step draws its art once as it scrolls into the middle of the screen, with no morph.
3. **The empty band at rest.** Recommended: keep it empty, as you asked. If it reads as a hole on the first recording, the fallback is a faint 4-point dot at each art box's shelf line, marking where something will be drawn.


## 10. The image prompts (one per drawing; generate Proposal first)

Each prompt is self-contained: paste one whole block. Same art direction for all four, so they share one hand and one scale. No reference image is needed (single objects); if the line weight or projection drifts from the cutaway, attach `docs/images/The cutaway, monoline, no people.jpg` and add "Match the line weight and isometric projection of the attached reference."

### P1 · Brief

```
A monoline ink illustration: a fine black line on pure white, every line the same weight (about 3 px at 2000 px wide), no shading, no hatching, no fills, no grey tones, no colour, 16:9. Drawn as if with one technical pen in long, confident, unbroken strokes, and as few of them as possible: a sparse drawing of about twenty strokes. No sketchy doubled lines, no stray marks, every line clean so it can be traced to vector. True isometric projection (30 degrees, no perspective) like an architectural drawing, but loose and hand-drawn, not ruler-perfect: lines that nearly meet, a pen that lifts. One small group of objects in the centre, resting on an implied ground (no ground line drawn), taking up the middle half of the width. Generous white margin on every side.

Subject: An open notebook lying flat, its two pages slightly curved at the spine. On the right page, three short wavy lines of handwriting drawn as loose scribbles (not letters). A plain pen lying diagonally across the left page, cap on.

AVOID: people, hands, faces; text, letters, numbers, logos; shading, shadows, gradients, cross-hatching, fills, grey wash; colour; perspective distortion; a background, a table surface, a frame or border; any other objects.
```

### P2 · Proposal

```
A monoline ink illustration: a fine black line on pure white, every line the same weight (about 3 px at 2000 px wide), no shading, no hatching, no fills, no grey tones, no colour, 16:9. Drawn as if with one technical pen in long, confident, unbroken strokes, and as few of them as possible: a sparse drawing of about twenty strokes. No sketchy doubled lines, no stray marks, every line clean so it can be traced to vector. True isometric projection (30 degrees, no perspective) like an architectural drawing, but loose and hand-drawn, not ruler-perfect: lines that nearly meet, a pen that lifts. One small group of objects in the centre, resting on an implied ground (no ground line drawn), taking up the middle half of the width. Generous white margin on every side.

Subject: Two sheets of paper lying flat, slightly fanned so a corner of the lower sheet shows. On the top sheet: three short wavy lines standing for text (scribbles, not letters), and near the bottom a horizontal line with one looping signature flourish across it. A capped fountain pen lying beside the sheets, parallel to their long edge.

AVOID: people, hands, faces; text, letters, numbers, logos; shading, shadows, gradients, cross-hatching, fills, grey wash; colour; perspective distortion; a background, a table surface, a frame or border; any other objects.
```

### P3 · Build

```
A monoline ink illustration: a fine black line on pure white, every line the same weight (about 3 px at 2000 px wide), no shading, no hatching, no fills, no grey tones, no colour, 16:9. Drawn as if with one technical pen in long, confident, unbroken strokes, and as few of them as possible: a sparse drawing of about twenty strokes. No sketchy doubled lines, no stray marks, every line clean so it can be traced to vector. True isometric projection (30 degrees, no perspective) like an architectural drawing, but loose and hand-drawn, not ruler-perfect: lines that nearly meet, a pen that lifts. One small group of objects in the centre, resting on an implied ground (no ground line drawn), taking up the middle half of the width. Generous white margin on every side.

Subject: Three plain rectangular blocks stacked like three steps of a staircase, each a little higher than the last. A fourth block hangs just above the top step, held by a small hook on a thin vertical cable that runs up out of view, about to be set down.

AVOID: people, hands, faces; text, letters, numbers, logos; shading, shadows, gradients, cross-hatching, fills, grey wash; colour; perspective distortion; a background, a table surface, a frame or border; any other objects.
```

### P4 · Launch

```
A monoline ink illustration: a fine black line on pure white, every line the same weight (about 3 px at 2000 px wide), no shading, no hatching, no fills, no grey tones, no colour, 16:9. Drawn as if with one technical pen in long, confident, unbroken strokes, and as few of them as possible: a sparse drawing of about twenty strokes. No sketchy doubled lines, no stray marks, every line clean so it can be traced to vector. True isometric projection (30 degrees, no perspective) like an architectural drawing, but loose and hand-drawn, not ruler-perfect: lines that nearly meet, a pen that lifts. One small group of objects in the centre, resting on an implied ground (no ground line drawn), taking up the middle half of the width. Generous white margin on every side.

Subject: A folded manual (a thin booklet, closed) lying flat. Resting on it, a single key on a round key ring, the ring lying flat and the key pointing diagonally across the booklet's cover.

AVOID: people, hands, faces; text, letters, numbers, logos; shading, shadows, gradients, cross-hatching, fills, grey wash; colour; perspective distortion; a background, a table surface, a frame or border; any other objects.
```

---

## 11. As built (5 Dec 2026)

**The art.** Generated in AI Studio from section 10's prompts (`docs/images/commission/01-brief.jpg` … `04-launch.jpg`), then traced to pen strokes by `scripts/commission-art/`:

1. `trace.py`: skeletonise at 2×, walk the skeleton into polylines, prune spurs, join through junctions.
2. `build_art.py` with `order.json`: pen order (by hand for Proposal, outline-first rules for the others), fitted to the 1000 × 560 box.
3. `build_data.py`: the engine's file, `apps/mourad/public/how/commission-art.json` (37 KB raw, 15 KB gzipped).

Stroke counts: Brief 24, Proposal 27, Build 43, Launch 28.

**The move between steps changed (founder, 5 Dec 2026).** The skein of section 3 broke the line into pieces. Now nothing breaks:
- Three pens carry the line, each with a loose trailing line.
- On a move, each pen runs back along the strokes it owns, so the ink peels off the page as one unbroken line that floats and wiggles in a slow, curling flow.
- The pens then fly to the new step on arcing, spiralling paths.
- At the new step they draw the new drawing in the same pen order and at the same pace as a drawing from outside. Their lines feed the strokes and are used up as the last stroke ends.

A move now takes about 1.9 s (peel about 0.4 s, flight 0.26–0.68 s by distance, then the 1.2 s drawing). Leaving still retracts the ink, and any line still in the air is reeled in.

**Timings that differ from section 3.3.**
- A fresh drawing takes 1.2 s, not 0.9 s: 24 to 42 strokes don't fit in 0.9 s.
- The motion is computed per frame by the engine (`app/_how/commission/engine.ts`), not driven by GSAP: the line is a small simulation, so it needs no timeline.

**In the page.**
- `HowWeWork.tsx` wraps the steps in `.stepsWrap` and gives each step an `.art` box, the first grid row. The box is 160 px tall, and reserved only at 1024 px and up with a fine pointer that can hover.
- `CommissionArt.tsx` owns the canvas, which reaches 72 px above the band and 24 px below it. It also owns the pointer (60 ms dwell, 120 ms grace), the rail following the pointer (`data-pointing`, `data-on`), Stop motion and reduced motion (finished drawings fade), and off-screen pausing.
- The engine and the drawings load when the steps come within a screen.

**Calmer, centred (founder, 5 Dec 2026).** The spirals read as confusing, and Build looked pushed to the left. Changes:
- No spirals. Each pen flies on one gentle arc (lift 14, 22 and 30 px for the three pens), and its trailing line carries a slow travelling wave (4.5 px, 90 px wavelength) that grows towards the tail. The line is smoothed every frame and damped harder, so it flows rather than whips. A waiting pen bobs 5 px.
- Each drawing is centred in its box by its own width, not left-aligned. Build is narrower than the others, so it showed the gap most.
- Build's crane cable is cut at y 95 of the traced drawing, with the cut made exactly on the line, so a short cable stub stays above the hook.

