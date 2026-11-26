# 09 · The works

Status: **spec and mockups only, pending the founder's 10-second cold test** (prompt 07, 26 Nov 2026). Build comes in the next prompt, after the test passes.
Direction: pinned (`docs/plans/`, `docs/design/`, `DESIGN.md`). `seed: none (pinned)`. Skills used: `impeccable shape` (no discovery round: the brief in prompt 07 is precise and the direction is pinned, so the assumptions are written down here instead), `frontend-design`, `emil-design-eng`, `animate` and `choreograph` for the motion decisions below.
Numbering: 05–08 are the archived creature specs (`docs/archive/creatures/`), still cited across the repo, so this spec takes 09.

## 1. The idea

> The lines that fall from the MORAD letters continue into each card and build that arm's work, in the same engraved line language.

The hero says "One team. Three ways to *build*." The bars of light already fall from the stems of the letters. In each card, the same bars arrive and build what the arm makes. There is one system and three outputs, and nothing to decode: the card shows what the arm does.

| Arm | What the lines build | The cursor is | On hover |
| --- | --- | --- | --- |
| Labs | A generic circuit board: traces route themselves, then the parts seat | A probe | The part under the probe lights and is labelled; its traces carry a pulse out from it |
| Studio | An abstract interface drawn in lines (panels snap into a layout), then a workflow that runs node to node | The visitor's own pointer | The interface answers: a button presses, a panel opens, the workflow re-routes through the node pointed at |
| Robotics | A concept interior-finishing robot working a wall from rough to finished, line by line. Labelled **Concept** | Where it works next (a mark on the wall) | It turns to the spot, plans its arm there without touching the wall or itself, and the finished strip grows where the pad has been |

What a visitor should read in 10 seconds: Labs means hardware and experiments, Studio means software products and AI workflows, Robotics means a machine that finishes interior walls. The cold test (section 12) checks exactly this.

## 2. Where the works live

- **The works band:** the card's foot, `data-works-band`, bled to the card's left, right and bottom edges, 8 px under the subdomain row. **240 px tall** at every width; prompt 07 sets it to 24 px until the works land.
- **One canvas per card, the size of the band.** Nothing is drawn above the band's top edge, so nothing can ever cover the card's name, line or subdomain row. The text limiter in `LinesPass` (`caps`) is off for the works. A test asserts that the band's top is at least 8 px below the subdomain row's bottom at 1440, 1280, 1024, 768, 390 and 360 px, and at 200% text size.
- **The composition frame.** Each work is composed in a fixed frame centred in the band, so a wider card shows more of the card's surface around it, never a bigger work, and a still can match the live canvas pixel for pixel:

  | Layout | Card width | Frame width × height |
  | --- | --- | --- |
  | 3 across, 1280 px and up | 365–405 px | 360 × 240 |
  | 3 across, 1024–1279 px | 288–365 px | 288 × 240 |
  | Stacked, below 1024 px | 312 px (360 viewport) and up | 312 × 240 |

  Scene layouts are authored for each frame width: the same parts, re-spaced, never scaled down (a scaled engraving changes its line period).
- **The card stays one link** with the accessible name it has now ("Enter Labs, …, labs.morad.com"). The band, the canvas, every label and the Concept tag are `aria-hidden`, have no tab stop and never take pointer events away from the link (`pointer-events: none`; the pointer is read from the link).

## 3. The line language

The same bars, period and ink as the wordmark and the falling light. Every value comes from the page's tokens at runtime, never a copy:

| | Value | Source |
| --- | --- | --- |
| Period | 4 px at 1×; 3.5 px at 2× and up; 3 px below 480 px wide. In device px, rounded to a whole number, never fewer than 2 | `--bar-period` |
| Line at full tone | 2 px of 4 (half-width 0.25 of the period, `LinesParams.maxWidth = 0.25`) | `--bar-line` |
| Line at tone t | half-width `mix(0.14 px, 0.25 · period, t^0.9)`, brightness `mix(0.35, 1, t)` | `LinesPass` |
| Ink | Lamp Paper `#f4f4f1` | `--paper` |
| Ground | Shell Black `#121212`, opaque where the subject is drawn (`"ground"` variant) | `--bg-1` |
| Phase origin | the frame's left edge, on a whole CSS px | `LinesParams.origin` |
| Bloom | 0.18, from mip level 3 | |
| Accent | none at rest (the Three Dots Rule). Hovered: the lit part's lines mix 50% toward the arm's accent; Studio's active route 40% | `--labs`, `--studio`, `--robotics` |

**Tone budget** (what reads as what): ground or board 0.15; walls and panels 0.24–0.56; parts 0.62–0.95; traces 0.78; hovered and active 0.95–1.0. Below about 0.15 a line breaks into dots, and above 0.95 lines merge.

**The geometry rule this language imposes** (found in the mockups): the hairlines are vertical, so a thin horizontal stroke breaks into a row of dots. Every stroke that must read as a line is vertical, at 45°, or at least 3.6 units thick. Studio's workflow edges are routed straight or at 45° for this reason, and Labs' traces at 45°.

## 4. How the lines enter the card and become the work

The constraint from the founder's note in prompt 05: the light is never drawn over the card's text, and never over the built work at rest.

1. **They enter at the stems.** The light arrives at the band's top edge only in the columns under the letter stems that actually cross this card. That is the same `WORDMARK_STEMS` gradient the card's tail uses, placed by the wordmark's live box, so each card gets its own columns. At 1440 px (cards 405.3 px wide), in px from the card's left edge:

   | Card | Columns |
   | --- | --- |
   | Labs | 51.6–55.6 (the M's hairline), 159.0–199.6, 301.5–329.2 |
   | Studio | 115.4–142.1, 223.7–249.8, 381.8–405.1 |
   | Robotics | 50.2–77.3, 165.2–195.3, 323.1–349.8 |

   Stacked (below 1024 px) each card spans the whole name and gets all ten columns. These are derived at runtime, never hard-coded.
2. **They fall.** The columns' front drops from the band's top to its foot over 600 ms on `--ease-out`. The head is the brightest part (tone 0.78 over the last 36 px), and the trail stays at 0.28, like light poured down the column. The light never exists above the band's top edge.
3. **They turn into the object.** Each part is revealed by its nearest column: its hairlines light one after another, outward from that column (sideways only, at the rate the schedule gives), and as each hairline crosses the part it takes the part's tone. The columns are drawn first and the parts overwrite them, so free light is never drawn over a part, even mid-build.
4. **They leave.** Once the first structure (the board, the window frame, the wall) is engraved, the columns fade to nothing over 600 ms (Labs 1.4–2.0 s, Studio 1.6–2.2 s, Robotics 1.5–2.1 s). **At rest there is no free light in the band**: every bar left is the work's own engraving.

## 5. The three works

Times are seconds from the moment the build starts (section 6). Every schedule ends at **4.9 s or earlier**.

### Labs: the board

- **Model:** a two-layer board with four plated mounting holes (dark, tone 0.05), and on it a QFP microcontroller (body tone 0.62, 36 gull-wing pins), a crystal, a regulator with its tab, an electrolytic capacitor, two resistors, a ceramic capacitor and a 5-pin header. All are generic, with no markings, logos or part numbers. Hard surfaces have 0.4-unit edge bevels, so each face catches the light differently (the mockups use plain boxes). Nine traces with pads, routed at 45°.
- **Camera:** elevation 56°, yaw −17°, fov 22°, so the board reads as a board at a glance and the chip's pins read as pins.
- **Build schedule (a real dependency graph, played as a paused GSAP timeline seeked by the surface's clock):**

  | When | What | Depends on |
  | --- | --- | --- |
  | 0–0.6 | the light falls | |
  | 0.4–1.3 | the board engraves outward from its nearest column | the light at the board's top edge |
  | 1.1 + 0.16·i, for length / 120 u/s | trace i routes from its source pad; its pads appear first | the board; its source part's pad |
  | max(2.4 + 0.3·order, last trace into its pads) + 0.42 | each part seats: drops 26 units onto its pads on `--ease-out` | **every trace to its pads is complete** |
  | 1.4–2.0 | the light leaves | the board |
  | ≤ 4.7 | done | |

- **Hover (the probe):** over the band, a fine pointer becomes a probe: `cursor: none`, and a probe needle is drawn with its tip at the pointer (shaft rising up and to the right, tone 0.95). The part under the tip lights (hit test against its projected hull plus 6 px; topmost wins): tone ×1.3, lines 50% toward Labs Blue, 160 ms in, 200 ms out. Its label appears 22 px above its projected top, clamped 8 px inside the band: Geist Mono 400, 11 px, Soft Ink, lower case (`microcontroller`, `crystal`, `regulator`, `capacitor`, `resistor`, `header`), fading 160 / 200 ms. Each trace joined to that part carries a pulse out from it: a Gaussian brightening (sigma 9 units, +0.9 tone) at 220 units/s, repeating each `length / 220 + 0.18` s. After 5 s without pointer movement the pulse stops and the part stays lit. Leaving the band restores the normal cursor.

### Studio: the interface, then the workflow

- **Model:** a window plate standing upright, with a title bar, a sidebar of four bars, a header block, two cards each with three bars of "text" (bars, never letters), and one button. To its right, a five-node workflow: `in → model → out` and the branch `model → tool → check → out`. The `model` node is larger, with two concentric rings. Nothing has words, logos, icons or a real product's layout: it is clearly a line drawing of an interface, not a screenshot (see section 13, issue 3).
- **Camera:** elevation 6°, yaw −11°: nearly frontal, like looking at a screen.
- **Build schedule:**

  | When | What |
  | --- | --- |
  | 0–0.6 | the light falls |
  | 0.4–1.1 | the window frame engraves outward from its column |
  | 1.0 + 0.09·i, 260 ms each, `--ease-out` | the six panels snap in, each from 22 units toward the viewer |
  | 1.9–2.2 | the text bars come up |
  | 2.1 + 0.08·i, 300 ms each | the five nodes snap in from 14 units toward the viewer |
  | 2.4 + 0.1·i, at 140 u/s | the edges draw from their source |
  | 3.3–4.5 | one run: a token travels `in → model → tool → check → out`, and each node brightens for 120 ms as it arrives |
  | 1.6–2.2 | the light leaves |

- **Hover (the pointer is the visitor's):** the system pointer stays. Over the button, it presses (1.6 units back, tone ×0.8, `--dur-press` 120 ms) and releases on leaving. Over a card panel, the panel opens (height ×1.45 from its top edge, 240 ms `--ease-out`), and closes in 200 ms. Over a node, the workflow re-routes through it: the route's edges go to tone 0.72 with 40% Studio Coral, and the token runs the new route once (1.2 s), then holds at `out`. Over `model`, the route is the direct one.

### Robotics: the robot and the wall (Concept)

- **Model:** a wall panel (not the whole band, so the robot reads against the card's own ground) and a concept finishing robot: a four-wheeled base, a turret (yaw), a lift mast, then shoulder, elbow, wrist pitch and wrist yaw, ending in a flat finishing pad. It has no brand, no specs and no dimensions shown. Hard-surface modelled: chamfered base, filleted joint housings, and a pad with a visible edge.
- **Rough to finished, line by line:** unfinished plaster is drawn as **broken** hairlines. Noise in world space (frequencies 0.5 × 0.09 and 1.3 × 0.31 per unit, weights 0.6 / 0.4) cuts a line wherever it falls below 0.47, and elsewhere sets its width. Finished wall is **continuous, even** hairlines at 1.5× the wall's tone. Where the pad passes, each hairline it crosses becomes whole. This is "line by line" in the literal sense.
- **Camera:** elevation 11°, yaw −29° (from the left), so parallax places the robot to the right of the strips it has finished.
- **Build schedule:**

  | When | What |
  | --- | --- |
  | 0–0.6 | the light falls |
  | 0.4–1.2 | the wall engraves (rough) outward from its column |
  | 0.8–1.6 | the robot engraves, settling 18 units onto its wheels, `--ease-out` |
  | 1.7–4.4 | three vertical passes of the pad, 26 units wide (up, down, up), with 0.15 s moves between them. The robot's own planner (section 8) drives every motion |
  | 4.4–4.9 | the pad retracts 10 units along the wall normal, then the arm parks |
  | 1.5–2.1 | the light leaves |
  | from 1.6 | the **Concept** label: Geist Mono 400, 11 px, Soft Ink, at the band's bottom-right (24 px from the right, 16 px from the foot; 16 px from the right below 700 px), aria-hidden |

- **Hover (where it works next):** the pointer's ray meets the wall plane, and that point, clamped to the worked area of the wall, is the target. A ring mark (3 units, 50% Robotics Yellow) shows it. The robot turns, and the planner (section 8) takes the pad there: retract, transit, approach along the wall normal, contact. While in contact, the finished strip grows under the pad's footprint. A moving pointer re-targets after it has rested 120 ms. On leaving the band, the robot retracts and parks within 1.2 s. Finished strips stay for the life of the page (nothing is stored).

## 6. Motion rules

- **Builds once.** The build starts the first time at least 50% of the band is in view (60% on touch), and only once per page load. It never replays on scroll, hover or resize; a resize redraws the current state at the new frame width.
- **The ready gate.** It starts only if the surface is ready (code fetched, programs linked) within 600 ms of the band reaching that threshold. If not, there is no late build: the band shows the finished work (the still), so motion never surprises a visitor who has already looked away.
- **Within 5 s, then still.** Every schedule ends by 4.9 s. Afterwards the loop stops (`Surface` returns no more frames), and only hover draws.
- **Off screen mid-build:** the build pauses below the view threshold and resumes where it was. It never restarts.
- **Hover is hover only:** `@media (hover: hover) and (pointer: fine)`. On touch the work builds and then holds; a tap navigates. Keyboard focus shows the card's outline and grid border only, and nothing in the work moves (DESIGN: keyboard focus is never animated).
- **Curves:** `--ease-out` for every snap, seat and settle; linear for routing and tokens (they are travel at a speed); the planner's trapezoidal profiles for the robot. No new curve.
- **Flashes:** nothing brightens more than 3 times a second. The node arrival flashes are 120 ms, at least 240 ms apart.
- **Reduced motion:** no build. The finished work is drawn once, identical to the still. Hover states are single-frame changes: the Labs part lit and labelled with no pulse; the Studio button pressed, panel open or route lit, with the token at `out`; the robot cut to its planned pose at the target with the strip there finished, and cut back to park on leaving.

### Stop motion (WCAG 2.2.2): decision

Nothing in the works moves on its own for more than 5 s. The build ends by 4.9 s and every hover motion is started by the visitor (the Labs pulse also rests after 5 s without movement). The hero's WebGL scene draws on demand, and the grid rests after 5 s. **So 2.2.2 no longer requires a pause, stop or hide control.** When the works ship, the "Stop motion" control, its boot script and the `morad:motion` key go: a control that controls nothing is noise, and today it already changes only its own label (see DESIGN.md). Reduced motion stays the way to get no motion at all. `@morad/render/motion` stays in the package for any future surface that does run longer than 5 s. If a later change makes anything run longer than 5 s on its own, the control comes back with it.

## 7. Engine: raw WebGL2 through `@morad/render`, not three.js

**Decision:** the works draw their geometry with raw WebGL2 into `@morad/render`'s `MaskTarget`, engraved by its `LinesPass` and hosted by its `Surface`. The models are authored in code from a small hard-surface kit: beveled box, chamfered cylinder, extruded 2D profile, swept strip. There is no glTF at runtime. The robot's kinematics and planner are a pure TypeScript module, and the assembly is a dependency graph played as a paused GSAP timeline.

The mockups in this prompt are built on exactly this pipeline (`scripts/mockups/the-works/works.js`, 11.3 KB gzipped for all three scenes, unminified), which is the evidence that it holds.

| | three.js feeding the lines pass | Raw WebGL2 (`@morad/render`) |
| --- | --- | --- |
| Cost on touch, where the hero loads no WebGL today | three.js would load for the cards alone: about 410 KB gzipped unminified (`three.core.js` 283.6 + `three.module.js` 126.7), roughly 150 KB or more tree-shaken and minified, plus `GLTFLoader` (25.7 KB gz) and the meshopt decoder (7.6 KB gz) | `@morad/render` 8.3 KB gz unminified, plus the scenes |
| Cost on desktop | Shared with the hero's WebGL chunk (242.5 KB gz, three + R3F), so small | Same small cost |
| The robot | `CCDIKSolver` is iterative CCD with no collision constraints; its result would be thrown away for the analytic IK plus checked planner that section 8 needs anyway | The chain is 6 joints (6 matrices). Analytic IK, the capsule collision model and the planner are plain TS, invariant-tested in Node with no GL |
| The assembly | Parts are rigid and move by transforms only; a scene graph adds nothing a 30-line TRS tree does not | The dependency graph is the system that owns the motion; GSAP plays it |
| Hover hit tests | `Raycaster` | Labs: projected hulls; Studio: projected rects; Robotics: the ray–plane intersection (`ray()` already exists in `math.ts`) |
| Sharing a context with `LinesPass` | Needs `renderer.resetState()` around every pass; a known source of state bugs | One owner of GL state |
| Models | glTF from Blender: good for organic or deforming forms | The subjects are boards, panels and a rigid machine: code-modelled primitives with real bevels |

**What would reverse it:** a future work that needs skinned or deforming meshes, or authored assets beyond the primitive kit. That work would move to three.js; desktop already pays for three.

## 8. The robot: kinematics, planning and its invariants

Units are scene units ("u", the robot's concept scale; nothing on the page states a size).

- **Chain:** turret yaw ±150°, lift 0–40 u (prismatic), shoulder pitch −30° to +110°, elbow pitch −150° to 0°, wrist pitch ±120°, wrist yaw ±90°. Upper arm 84 u, forearm 72 u, wrist 16 u, pad 26 × 26 × 4 u.
- **Limits:** yaw 90°/s; lift 30 u/s; shoulder and elbow 120°/s; wrist 180°/s. Accelerations at 4× each speed per second. Approach and retract are along the wall normal, at 40 u/s or less, over the last 12 u.
- **IK:** closed form. Turret yaw points the arm plane at the wrist centre. Shoulder and elbow solve the planar two-link problem, elbow up preferred, then the least joint travel. Wrist pitch and yaw lay the pad flat to the wall (normal within 2°). Unreachable targets are clamped to the nearest reachable point inside the wall's worked area.
- **Collision model:** an oriented box for the base; capsules for the mast (r 7), upper arm (6), forearm (5) and wrist (4); a box for the pad. Planes for the wall and the floor.
- **Planner:** retract 12 u along the normal, then a synchronised trapezoidal joint-space transit to a pre-contact pose 12 u off the wall, then approach. The path is checked every 0.5° of the fastest joint (and at least every 1 ms of motion). If a segment fails, insert the park pose as a via-point and re-plan once. If that also fails, or 2 ms of compute is spent, the robot does not move and the target mark dims to 40%.
- **Invariants** (`node:test`, no GL; 10,000 seeded random targets and 1,000 seeded pointer paths, plus every schedule of section 5):
  1. No link other than the pad is ever closer than 2 u to the wall; the wrist no closer than 1 u. The pad reaches 0 only in contact, and never goes past the wall.
  2. No non-adjacent pair of links is ever closer than 1.5 u. Nothing goes below the floor.
  3. Every joint stays inside its limits, speeds and accelerations, sampled at 1 ms.
  4. In contact, the pad's position error is 2 mm-equivalent (0.2 u) or less, and its normal is within 2° of the wall's.
  5. The finished area only ever grows, and only where the pad has touched.
  6. The schedule's three passes and the park end by 4.9 s.

## 9. First paint, stills and failure

- **Stills:** the rest frame of each work, rendered by the live renderer itself (a `scripts/works-stills.mjs`, like the creatures' was), for each frame width × line period: 360 at 1× and 2×, 288 at 1× and 2×, 312 at 2× and 3× (the 3 px period). AVIF and WebP, picked by `<picture>` media queries, never resampled. Expect 10–25 KB each, with one per card loaded. They are regenerated whenever a work, a token it reads or the band changes, and never drawn by hand.
- **Boot:** an inline script before first paint sets `data-works="build"` on `#arms` when a build can play (no reduced motion, WebGL2, no Save-Data). That hides the stills, so the band starts as the card's surface and the build has something to build into. Without script, with reduced motion or without WebGL2, the still shows: the finished work.
- **Failure:** a lost context, a failed program or a missed ready gate removes `data-works` and shows the still. There is no error state.
- **Loading:** the works chunk is fetched after the hero's entrance (1200 ms) and idle, on every device. On touch, the GL context is created only once a band is within 200 px of the viewport, so the first load does no WebGL work (the creatures' TBT lesson, archived 06 §9).

## 10. Budgets

| | Budget |
| --- | --- |
| JS before WebGL | unchanged: under 200 KB (now 173.7 KB); the works add nothing to the first load |
| LCP | unchanged: under 2.0 s on a mid-range phone over 4G. Stills are lazy except the first card's on phones |
| Works code, gzipped | `@morad/render` 12 KB or less; each work 14 KB or less; the robot's planner 6 KB or less |
| Main thread per frame (during build or hover) | p95 under 2 ms for one card; under 4 ms with three building at once; no long task over 50 ms from works code |
| At rest | zero rAF, zero timers |
| GL contexts | at most 3 for the works, plus the hero's 1 |

## 11. Accessibility

The work is decoration of a link whose name already says everything, so it is `aria-hidden` and not focusable. All three cards keep their accessible names. Labels and the Concept tag are visual only (Soft Ink on Shell Black is about 9:1). Hover never moves anything the keyboard can reach. Reduced motion: section 6. Forced colors: the band hides, as the world did.

## 12. The 10-second cold test

The kit is in `docs/design/morad-com/09-the-works-cold-test.md`, with a one-page answer sheet, `the-works-cold-test-sheet.html`, and the stimulus `screens/the-works-test-stimulus-1440.png` (video: `.webm`).

## 13. Issues with prompt 07, with evidence

1. **"Show the hero at 1440 for 10 seconds" does not show the works.** At 1440 × 900 the cards start at y ≈ 716 (peek 184 px) and the 240 px band starts at y ≈ 896, entirely below the fold (`screens/the-works-rest-1440-full.png`). The stimulus is therefore the 1440 × 900 view scrolled so all three cards are whole (headline and cards in view, the name cut at the top). Whether the first screen at 1440 should show the works (a smaller peek, or a shorter band) is a founder decision; it is not changed here.
2. **The Stop motion control** is decided in section 6: not needed once the works ship.
3. **"No fake UI" (`PRODUCT.md`) and Studio's interface.** The Studio work is an interface drawn as an illustration, which brushes against that rule. It stays on the right side of it by having no words, no logos, no real product's layout, and a line-drawn look that cannot pass for a screenshot. The cold test's question 4 should catch it if anyone reads it as a fake screen.
4. **The Robotics label** is required by `PRODUCT.md` ("concepts clearly labeled"), but DESIGN.md's Doors rule used to forbid a "Concept" tag in a card. DESIGN.md now makes the exception explicit.

## 14. The mockups: what they are and are not

`scripts/mockups/the-works/capture.mjs` injects `works.js` into the running production app's cards (band set to 240 px) and draws through the real `@morad/render` `MaskTarget` and `LinesPass` (with `maxWidth` 0.25, added in this prompt), at the page's own bar period.

- `screens/the-works-rest-1440.png`, `-1440-full.png`, `-rest-390.png`, `-390-full.png`: the three cards at rest.
- `screens/the-works-storyboard-labs.png`, `-studio.png`, `-robotics.png`: key frames at 0.3, 0.9, 1.6, 2.4, 3.3, 4.2 s, rest, and one hover.
- `screens/the-works-test-stimulus-1440.png` and `.webm`: the cold-test stimulus.

They are **not** the build:

- The geometry is stand-in geometry: plain boxes and cylinders, with no bevels.
- The scenes are laid out to the band's width, not to the fixed frames of section 2.
- The robot's IK is the analytic core only: no planner and no collision checks. Some frames show the arm stretched or the pad off the wall between passes, which the planner forbids.
- Labs' small parts read as blocks rather than components.

The mockups judge readability, the line language and the choreography, not modelling.

## 15. Open for the founder

- The cold test's result (section 12) decides whether the works are built.
- Whether the works should be in the first screen at 1440 (issue 1).
- The part labels' wording, and whether Labs' probe hides the system cursor (`cursor: none`) or draws next to it.
