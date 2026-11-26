# 09 · The works

Status: **v2 (prompt 08, 27 Nov 2026): spec, interactive prototype and captures, pending the founder's review and the 10-second cold test.** Nothing is built into the app. v1 (prompt 07) is kept where it still holds; what it replaced is in section 15.
Direction: pinned (`docs/plans/`, `docs/design/`, `DESIGN.md`). `seed: none (pinned)`. Skills used: `impeccable shape` (no discovery round: prompt 08 is precise and the direction is pinned), `emil-design-eng`, `animate` and `choreograph` for the motion values, `impeccable critique` on the captures (section 18).
Numbering: 05–08 are the archived creature specs (`docs/archive/creatures/`), so this spec takes 09.

## 1. The idea

> The lines that fall from the MORAD letters continue into each card and build that arm's work, in the same engraved line language. **One team:** the same person appears in all three cards, building three kinds of thing. **The cursor is that person's hand.**

The hero says "One team. Three ways to *build*." The bars of light fall from the letters into each card and build a person at work and the thing they are making. It is the same person every time, with the same body, scale and gestures, so the three cards read as one team with three outputs. The film idea of an engineer handling floating work with their hands is used **for the gesture only**. Nothing here imitates a film's look: there are no blue glass HUDs, no glow, no costume, no character and no likeness. It is all the page's own engraved hairlines.

| Arm | The person | The work | The cursor (their hand) |
| --- | --- | --- | --- |
| **Labs** | Stands at a workbench, a drone floating over it | A **quadcopter** in exploded view: frame, four motors, four propellers (blades in rotor discs with guards), flight-controller board, battery, camera | The hand pulls it further apart and turns it. The two parts nearest the hand lift and name themselves: `motor`, `propeller`, `flight controller`, `battery`, `camera`, `frame` |
| **Studio** | Stands in front of three floating screens | **A phone** with an app layout, **a dashboard** with a bar chart, **an AI chat panel** with message bubbles. Shapes and bars only, never words or numbers | The hand moves the screens. Panels near it lift; the one under it follows (rubber-banded) and settles back into the layout when the hand moves away. Touching the chat grows a new bubble in |
| **Robotics** | Stands beside the wall, directing the robot | The concept finishing robot works the wall from rough to finished (v1, kept), labelled **Concept** | The person points; the robot plans its pad to the spot on the wall under the cursor and finishes a strip there |

Robotics has two variants in the prototype, **with the person** (default; all three cards share one figure, which is the point) and **robot only** (v1's grammar: the cursor marks the spot). The founder chooses (section 19).

What a visitor should name in two seconds, from a still at 1440 or 390 (prompt 08): Labs, "a drone being taken apart"; Studio, "someone arranging app screens"; Robotics, "a robot finishing a wall". The cold test (section 14) now checks this, plus what the person is doing.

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

**The person's lane.** In every card the person stands on the left of the band, with their root inside a lane about 50 units wide (`home` at the band's left edge + 40–50 units). The work owns the middle and right. The person may lean and step inside the lane, never out of it, so they never stand in front of the work's key part (section 5).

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

**v2 additions.**

- **The person is solid, the floating work is projected.** The person (and the bench, the wall and the robot, which are real objects) draws at the normal line weight. The drone and the screens draw **thinner and brighter**: the mask's g channel now carries a line weight (`LinesParams.weight`, added to `@morad/render` in this prompt). 0.5 is the normal line; the floating work uses 0.22, which gives about 0.6 of the width and 1.2 times the brightness. "Projected" versus "solid" reads without any glow.
- **The person's tone:** body 0.36 (ambient 0.72), plus a contour term `0.62 · (1 − |N·V|)^2.2`, so the silhouette has a stronger edge where it meets the ground and where an arm crosses the body. That is the "vague outline": a presence drawn in the same lines, with no face detail.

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

In v2, the solid things (the person, the bench or wall) engrave first from the nearest column (0.4–1.3 s); the work arrives after (from 0.9 s).

## 5. One interaction grammar, the same in every card

Every card runs the same hand controller (`scripts/mockups/the-works/v2/figure.js`) with the same constants. Only the work's answer differs.

| | Behaviour | Value |
| --- | --- | --- |
| **No cursor** | The work builds once when the band is first ≥ 50% in view (≥ 60% on touch). The person performs **one demonstration** during the build, driven by a scripted cursor through the *same* controller, then holds a calm pose | Build ends ≤ 4.9 s; demo Labs 1.9–4.0 s, Studio 2.25–4.3 s (offset so the two don't move in unison), Robotics 1.3–2.3 s |
| **Cursor arrives** | The person turns toward it, and their hand goes to it. The first visible change is on the first frame | measured: the band changes on the first 16.7 ms step in all three cards (`the-works-v2-perf.json`) |
| **Hand follow** | Critically damped filter on the hand target, per axis, closed form (exact at any dt). A moving cursor is trailed by 2/ω | ω = 20 rad/s → **100 ms** lag, no overshoot (not floaty) |
| **Turn** | Body yaw toward the cursor, kept 3/4 (40°–72° from the camera) so the body stays readable | ω = 12 rad/s |
| **Reach** | Two-bone IK (shoulder, elbow, wrist), elbow pole down and out; the elbow never hyperextends; the reaching arm is the one nearer the camera | upper arm 30, forearm 26, hand 7 units (cm) |
| **Out of reach** | First **lean** (only for what the arm can't reach standing), then **step** within the lane (one foot at a time, 0.3 s per step, 7 cm lift, a dead zone so small moves don't walk). Past that, the arm straightens toward the cursor and **points** (index finger out). Never stretched | lean ≤ 15°, ω 10; step ω 5.5; point when the target is ≥ 0.96 of reach |
| **The work answers** | The filtered hand target, so the work and the hand share one lag (when the hand points, the work answers the point) | section 7 per card |
| **Cursor leaves** | The arm lowers and the work settles | arm ω 8 (within 1% in 0.83 s); work ω 7 (Labs, Studio) or the planner's retract and park (Robotics, ≤ 1.1 s). **All under 1.2 s** |
| **Over the card's text** | The cursor is over the card but above the band: the person turns toward it and raises the hand to the band's top edge (nothing is drawn above the band) | y clamped to 8 px inside the band |
| **Reduced motion** | No build: the finished state, identical to the still. Hover is a single-frame cut to the "hand at the cursor" pose with the work's answer applied; leaving cuts back | no interpolation |
| **Touch** | The build plays once, then holds. No hover. A tap navigates | |
| **Clicks** | Always navigate. Nothing in the band is focusable; the canvas is `pointer-events: none` and the pointer is read from the link | unchanged |

**The person never covers the work's key part:** the lane keeps the body on the left; only the hand and forearm enter the work's area, and they are drawn in front of it as a person's hand would be.

## 6. The figure

- **What it is:** a vague outline of a person, engraved: head, neck, chest, hips, upper arms, forearms, hands, thighs, shins, feet. Plain work clothes (straight trousers, a boxy jacket), no face detail, no hair styling, no gendered shape. 175 units (cm) tall, about 190 CSS px in the 240 px band.
- **How it's made: in code, our own work, no asset.** Seventeen joints drive rigid, tapered capsules and ellipsoids (lathe meshes) that overlap at the joints. No CC0 mannequin and no Blender export is needed, so there is no licence question (`docs/archive/creatures/08-creature-assets.md` rules are met by construction).
- **Why no skinning:** at the band's scale the figure is about 10 hairlines wide at the shoulders and 2–3 across an arm. What skinning adds (the skin bending smoothly at elbow, shoulder and knee) spans less than one hairline, so overlapping rigid segments draw the same picture. See section 9.
- **Motion:** procedural. IK for the reaching arm and both legs, the lean, the steps and the turn (section 5), plus the authored poses that matter at this scale: **rest** (arms hanging, 3/4 facing the work), **reach**, **point**, **lean**. Pinch, pull-apart and rotate are below the resolution of a 4 px line (a hand is about 7 px long), so the work carries them: the drone comes apart and turns, the screen follows. The cursor is one hand, so the demonstrations are one-handed.
- **Readability test (silhouette alone, first):** `screens/the-works-v2-figure-silhouette-1440.png` and `-390.png`: rest, reach, point (out of reach), lean and step, reach low, turned to the other side. Each reads as a person at a glance at 1440 and on a 390 phone (3 px period). The reaching forearm, being near-horizontal, engraves as a row of short vertical dashes; it still reads as an arm because the hand and shoulder anchor it.

## 7. The three works

Times are seconds from the moment the build starts. Every schedule ends at **4.9 s or earlier**. Units are cm. All three cards use **one camera**: fov 22°, 568 units away, 8° elevation, −12° yaw, looking at y = 80. Robotics turns it to −28° yaw and 10° elevation, at the same distance, so the arm's reach toward the wall shows (the person stays the same size).

### Labs: the drone

- **Model:** an X frame (centre plate and four arms on the diagonals), four motor bells, four two-blade propellers each inside a rotor disc with a thin guard ring, a flight-controller board with a chip, a battery on top, a camera with a lens at the front. Generic, with no markings or brand shape. Scale 1.0, floating just above the bench; tilted 80° toward the viewer, so the X and the four rotor circles (the shape everyone knows as "a drone") face the camera. (64° in the first pass read as "a molecule model or a desk fan"; section 18.)
- **The bench:** a top at 86 cm and four legs with a stretcher, solid, tone 0.2.
- **Exploded view:** each part moves along its own direction by `explode · dir` (propellers up 36 and out 4; motors up 17 and out 7; battery up 32; board up 14; camera forward 20). At rest `explode = 0.18`: the still says "drone" first and "taken apart" second (0.34 read as a cluster of paddles).
- **Build:** the light falls 0–0.6; the bench and person engrave 0.4–1.3; the parts arrive in order (frame, motors, propellers, board, battery, camera) 0.9–2.5, each dropping 18 units on `--ease-out`; the light leaves 1.4–2.0; **demonstration** 1.9–4.0: the hand reaches in, pulls the drone apart (explode toward 1.0) and turns it, rests on a motor (its label shows), and lowers; the drone settles to the rest explode.
- **Hover:** `explode = clamp(1.25 − d / 120 px, rest, 1)` where d is the hand's distance from the drone's centre; yaw follows the hand's horizontal offset (±38°). The two parts nearest the hand (Gaussian, σ 26 px) lift 9 units along their direction, brighten 25% and mix 35% toward Labs Blue (kept low so it never reads as a tinted hologram); each names itself in Geist Mono 11 px, Soft Ink, above the part (no duplicate names, labels at least 16 px apart). Springs ω 9 in, ω 7 out.

### Studio: the screens

- **Model:** three rounded panels, each an outline (tone 0.82), a dark screen (0.16), and content at two tones (0.48 and 0.86). They turn 10° toward the person.
  - **Phone** (42 × 84): speaker slit, header block, three list rows (avatar circle and two bars), tab bar, home bar.
  - **Dashboard** (118 × 78): sidebar, three tiles each with a bar, an eight-bar chart on a baseline. The bars are shapes, not data: no axis, no values.
  - **Chat** (58 × 82): header, alternating left and right bubbles, the input with a send button.
  - Nothing has words, numbers, logos or a real product's layout. They are line drawings of screens, not screenshots (section 16, issue 4).
- **Build:** the light falls 0–0.6; the person engraves 0.4–1.2; the panels snap in from 22 units toward the viewer, 0.9 + 0.12·i over 260 ms; content 1.35 + 0.1·i over 300 ms; the light leaves 1.4–2.0; **demonstration** 2.25–4.3: the hand takes the phone, moves it (it follows, then settles), then touches the chat, and a new bubble grows in.
- **Hover:** the panel under the hand (front first, +4 px) is held: it lifts 16 units toward the viewer, tilts 6°, brightens 20% and mixes 45% toward Studio Coral. It follows the hand rubber-banded to 40 units from its slot, and lets go past 70. Other panels lift up to 35% with the hand's proximity (40 px falloff). Leaving: everything springs home (ω 7). **Touching the chat** (the hand entering it, at most once per 0.7 s) adds a bubble at the foot that grows over 240 ms and pushes the others up; the oldest leave at the top.

### Robotics: the robot and the wall (Concept)

- **Model, kinematics and planner:** as v1 (the robot) and section 10 (its invariants). The wall is now **partial**: it ends just past the robot, so the robot's upper body reads against the card's own ground, and with the person it starts 56 units right of them, so there is floor between the person and the wall.
- **Rough to finished (fixed per prompt 08):** rough plaster is now **patches**: world-space value noise at low frequency (0.08 × 0.045 and 0.19 × 0.1 per unit, weights 0.65 / 0.35). Below 0.36 the plaster is **absent** (the hairline breaks for a patch, not a pixel); above it the line's tone varies gently. (A 0.47 threshold read as stains or mould; section 18.) Finished wall is continuous, even hairlines at 1.9 times the wall's tone (0.2). At card size, rough reads as mottled patches and finished as clean strips (`the-works-v2-rest-*.png`).
- **The person (variant "person"):** stands at the wall's left end (lane 30 units). Build demonstration 1.3–2.3: they point at the first strip's start, then lower the arm while the robot works.
- **Build:** as v1: the light falls 0–0.6; the wall engraves 0.4–1.2; the robot 0.8–1.6; three passes 1.7–4.4; retract and park 4.4–4.9; the **Concept** label from 1.6.
- **Hover (after the build):** the spot on the wall under the cursor, clamped to the worked area, is the target. **The worked area starts 96 units clear of the person**, so neither the robot nor the target mark ever comes near them, wherever the cursor is (the first pass let the pad reach the person's hip; section 18). The person's hand goes to the cursor, so within reach they indicate the spot and beyond it they point at it. A ring mark (5.5 units, 50% Robotics Yellow) shows the spot. After the cursor has rested 120 ms, the planner retracts 12 units along the wall normal (0.14 s), transits in joint space (0.22–0.8 s at the joint speed limits), approaches (0.16 s), and the finished strip grows under the pad over 0.6 s. Leaving: retract and park (≤ 1.1 s). Finished strips stay for the life of the page (the last nine).
- **Robot only (variant "solo"):** the same, without the figure. The wall starts further left.

## 8. Motion rules

- **Builds once,** when the band is ≥ 50% in view (60% on touch), once per page load; never replays on scroll, hover or resize.
- **The ready gate:** as v1: if the surface isn't ready within 600 ms of the threshold, the band shows the finished still and there is no late build.
- **Within 5 s, then still:** every schedule ends by 4.9 s, including the demonstrations. Afterwards the loop stops; only hover draws, and the loop stops again once everything has settled (all springs within 0.1 px / 0.1°).
- **Off screen mid-build:** pauses and resumes; never restarts.
- **Hover is hover only:** `@media (hover: hover) and (pointer: fine)`. Keyboard focus moves nothing in the work.
- **Curves:** `--ease-out` for every arrival; critically damped springs for everything the hand drives (no overshoot, so nothing wobbles); the planner's eased segments for the robot.
- **Flashes:** nothing brightens more than 3 times a second.
- **Reduced motion:** section 5.
- **Stop motion (WCAG 2.2.2):** decided in v1 and unchanged: nothing moves on its own for more than 5 s, so no pause control is required once the works ship.

## 9. Engine: decided again, with numbers (revisits v1 section 7)

v1 chose raw WebGL2 and wrote down what would reverse it: "a work that needs skinned or deforming meshes". A rigged person looked like exactly that, so the decision was re-run with measurements.

**Decision: stay on raw WebGL2 through `@morad/render`. The person is rigid segments on a skeleton, with no skinning, no three.js and no asset.**

| | three.js feeding the lines pass | Raw WebGL2, GPU skinning | **Raw WebGL2, rigid segments (chosen)** |
| --- | --- | --- | --- |
| JS on **touch** (the hero loads no WebGL there today) | **135.8 KB gz** minified for the skinning subset (`WebGLRenderer`, `SkinnedMesh`, `Skeleton`, `Bone`, `ShaderMaterial`, `WebGLRenderTarget`); **159.5 KB gz** with `GLTFLoader`. Measured with Vite 8 (Rolldown) from `three@0.187.0` | about 4 KB gz more than chosen (skinning shader and a small glTF reader), estimated | **5.4 KB gz** for the figure with its IK and meshes; **19.7 KB gz** for the whole prototype (`@morad/render`, the figure, all three scenes, the runner). Measured, minified |
| Asset | a rigged mannequin glb: about 20–50 KB with meshopt (estimate), plus the licence check | the same asset | **none** |
| JS on desktop | three is already in the hero's WebGL chunk (242.5 KB gz); the works would add the loader and asset (about 25 KB + asset), *if* they share the chunk | as chosen + asset | as touch: 19.7 KB gz |
| GL state | each card needs a three renderer and `resetState()` around every `LinesPass` draw; three renderers for three cards, plus the hero's | one owner | one owner |
| What the picture gains | smooth skin at the joints | the same | nothing visible: a joint's bend is under one hairline at 190 px tall (section 6) |
| Per-frame CPU (three cards at once, real time, 1440 @2× on this laptop's Intel Arc 140T, real mouse input) | | | **p50 0.6 ms, p95 1.1 ms** at 1× CPU; **p50 5.4 ms, p95 11.6 ms** at 4× CPU throttle (a mid-range-phone stand-in). The prototype allocates matrices every frame and rebuilds its label DOM every frame; the build removes both, and the budget (section 12) stays |

- **The robot keeps its analytic IK, planner and invariants** (section 10); none of it ever depended on the engine.
- **What would reverse this now:** a figure drawn large enough (about 400 px or more) that skin at the joints spans several hairlines, or a figure that needs clothing folds or a face. Then GPU skinning in raw WebGL2 comes first (it keeps one GL owner); three.js only if the asset pipeline (glTF, morph targets, animation clips) becomes the main cost.

## 10. The robot: kinematics, planning and its invariants

Units are scene units ("u", the robot's concept scale; nothing on the page states a size).

- **Chain:** turret yaw ±150°, lift 0–40 u (prismatic), shoulder pitch −30° to +110°, elbow pitch −150° to 0°, wrist pitch ±120°, wrist yaw ±90°. Upper arm 84 u, forearm 72 u, wrist 16 u, pad 26 × 26 × 4 u.
- **Limits:** yaw 90°/s; lift 30 u/s; shoulder and elbow 120°/s; wrist 180°/s. Accelerations at 4× each speed per second. Approach and retract are along the wall normal, at 40 u/s or less, over the last 12 u.
- **IK:** closed form. Turret yaw points the arm plane at the wrist centre. Shoulder and elbow solve the planar two-link problem, elbow up preferred, then the least joint travel. Wrist pitch and yaw lay the pad flat to the wall (normal within 2°). Unreachable targets are clamped to the nearest reachable point inside the wall's worked area.
- **Collision model:** an oriented box for the base; capsules for the mast (r 7), upper arm (6), forearm (5) and wrist (4); a box for the pad. Planes for the wall and the floor.
- **Planner:** retract 12 u along the normal, then a synchronised trapezoidal joint-space transit to a pre-contact pose 12 u off the wall, then approach. The path is checked every 0.5° of the fastest joint (and at least every 1 ms of motion). If a segment fails, insert the park pose as a via-point and re-plan once. If that also fails, or 2 ms of compute is spent, the robot does not move and the target mark dims to 40%.
- **Invariants** (`node:test`, no GL; 10,000 seeded random targets and 1,000 seeded pointer paths, plus every schedule of section 7):
  1. No link other than the pad is ever closer than 2 u to the wall; the wrist no closer than 1 u. The pad reaches 0 only in contact, and never goes past the wall.
  2. No non-adjacent pair of links is ever closer than 1.5 u. Nothing goes below the floor.
  3. Every joint stays inside its limits, speeds and accelerations, sampled at 1 ms.
  4. In contact, the pad's position error is 2 mm-equivalent (0.2 u) or less, and its normal is within 2° of the wall's.
  5. The finished area only ever grows, and only where the pad has touched.
  6. The schedule's three passes and the park end by 4.9 s.

The prototype's planner (`v2/robotics.js`) implements retract, transit and approach only. It has no collision checks and no invariant tests; those are the build's (above).

## 11. First paint, stills and failure

- **Stills:** the rest frame of each work, rendered by the live renderer itself (a `scripts/works-stills.mjs`, like the creatures' was), for each frame width × line period: 360 at 1× and 2×, 288 at 1× and 2×, 312 at 2× and 3× (the 3 px period). AVIF and WebP, picked by `<picture>` media queries, never resampled. Expect 10–25 KB each, with one per card loaded. They are regenerated whenever a work, a token it reads or the band changes, and never drawn by hand.
- **Boot:** an inline script before first paint sets `data-works="build"` on `#arms` when a build can play (no reduced motion, WebGL2, no Save-Data). That hides the stills, so the band starts as the card's surface and the build has something to build into. Without script, with reduced motion or without WebGL2, the still shows: the finished work.
- **Failure:** a lost context, a failed program or a missed ready gate removes `data-works` and shows the still. There is no error state.
- **Loading:** the works chunk is fetched after the hero's entrance (1200 ms) and idle, on every device. On touch, the GL context is created only once a band is within 200 px of the viewport, so the first load does no WebGL work (the creatures' TBT lesson, archived 06 §9).

In v2 the stills include the person in their rest pose.

## 12. Budgets

| | Budget |
| --- | --- |
| JS before WebGL | unchanged: under 200 KB (now 173.7 KB); the works add nothing to the first load |
| LCP | unchanged: under 2.0 s on a mid-range phone over 4G. Stills are lazy except the first card's on phones |
| Works code, gzipped | `@morad/render` 12 KB or less; each work 14 KB or less; the robot's planner 6 KB or less |
| Main thread per frame (during build or hover) | p95 under 2 ms for one card; under 4 ms with three building at once; no long task over 50 ms from works code |
| At rest | zero rAF, zero timers |
| GL contexts | at most 3 for the works, plus the hero's 1 |

Measured in the prototype (section 9): three cards at once at p95 1.1 ms at 1×, inside the 4 ms budget; at 4× CPU, p95 11.6 ms, outside it (and 349 frames over 20 ms in a 25 s run). The build must reach the budget on a throttled run before it ships: no per-frame allocation, the camera's inverse cached per resize, labels diffed instead of rebuilt, and the loop stopped at rest.

## 13. Accessibility

The work is decoration of a link whose name already says everything, so it is `aria-hidden` and not focusable. All three cards keep their accessible names. Labels and the Concept tag are visual only (Soft Ink on Shell Black is about 9:1). Hover never moves anything the keyboard can reach. Reduced motion: sections 5 and 8. Forced colors: the band hides, as the world did.

The person is decoration like the rest of the band: `aria-hidden`, never focusable, never named.

## 14. The 10-second cold test

The kit is in `docs/design/morad-com/09-the-works-cold-test.md`, with the one-page sheet `the-works-cold-test-sheet.html`. v2 adds question 3, "What is the person in each card doing?", and uses the v2 stimulus (`screens/the-works-v2-rest-1440.png`, video `the-works-v2-all-build.mp4`).

## 15. Replaced (v1, prompt 07)

The founder reviewed v1's mockups and replaced two of its works, for two reasons:

1. **Consistency.** "All three cards must be interactive the same way, or none. In what he saw, only Robotics answered the cursor." (v1 gave each card a different cursor: a probe, the visitor's own pointer, a target mark.)
2. **Readability.** "The Labs board and the Studio workflow graph beside the interface are hard to identify. A cold visitor can't tell what they are."

The v1 designs, kept for the record (section numbers inside them are v1’s):

#### v1 Labs: the board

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

#### v1 Studio: the interface, then the workflow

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

v1's screenshots stay in `screens/the-works-*` (without `v2`).

## 16. Issues

### With prompt 07 (v1, still open)

1. At 1440 × 900 the band sits below the fold, so the stimulus is scrolled until the three cards are whole. Whether the first screen should show the works is the founder's decision.
2. Stop motion: decided (section 8).
3. The Robotics **Concept** label is required by `PRODUCT.md`; DESIGN.md makes the exception explicit.

### With prompt 08

1. **"Their hand is where the cursor is" cannot hold everywhere.** The prompt also says "they never stretch" and "the person never covers the work's key part". In a 240 px band with a full-height person on the left, a human reach (63 cm, about 70 px) plus a 15° lean and a lane-limited step covers only the left half or so of the band. Resolution, in priority order: never cover the work > never stretch > hand at the cursor. Within reach the hand is at the cursor; beyond it the person points at it, and the work answers the cursor either way. (Alternative: crop the person at the waist and draw them twice as big. That doubles the reach in pixels, but it is a different picture and would need its own silhouette test.)
2. **The cursor over the card's text** (above the band): the hand can't follow it there without drawing over the text, which v1's founder note forbids. The person turns toward it and reaches to the band's top edge.
3. **"Pinch", "pull apart" and "rotate" as authored gestures** are below the band's resolution (a hand is about 7 px, under two hairlines). The work carries them instead; the cursor is one hand, so the gestures are one-handed. "Reach", "point", "lean" and "rest" are what reads.
4. **"No fake UI" (`PRODUCT.md`).** The phone, dashboard and chat are drawn interfaces, which the rule forbids if they could pass for screenshots. They stay on the right side of it by having no words, numbers, logos or real layout, and by being line drawings. The cold test's last question should catch anyone who reads them as a real product.
5. **"A CC0 base mannequin or one modelled in Blender"** is unnecessary at this scale (section 9); the figure is modelled in code. The Blender MCP was not available in this session in any case.
6. **"60 fps captures from real hardware."** The videos are rendered on this machine's GPU (ANGLE on the Intel Arc 140T; Chrome chose it over the RTX 5080) with the prototype's clock stepped at exactly 1/60 s per frame, so each frame of the 60 fps file is a real 16.7 ms step. They are not screen recordings of a live run, because a recorder drops and doubles frames. Real-time frame timing is measured separately (section 9, `the-works-v2-perf.json`). No phone was tested; 4× CPU throttling stands in for one.

## 17. The prototype and the captures

**Run it:** `sh scripts/review/serve.sh`, then `node scripts/mockups/the-works/preview.mjs`, then open http://localhost:4320. It injects `scripts/mockups/the-works/v2/` into the running app's cards (dev only, nothing in the app changes). All three cards are at real size, side by side, built on `@morad/render`, and answer the cursor. Keys: **R** replay the builds, **M** reduced motion, **T** touch (no hover), **V** Robotics with or without the person, **S** the silhouette test. Query: `?robotics=solo`, `?reduced`, `?touch`.

**Captures** (`node scripts/mockups/the-works/capture-v2.mjs`), all in `docs/design/morad-com/screens/`:

| What | Files |
| --- | --- |
| Each card, 60 fps, 1440 @2×: the build (6 s), idle (3 s), hover (6.4 s: enter over the text, reach, wander over the work, rest, move near the person, then out of reach so they point, leave, settle), reduced motion (3.4 s: finished state, two hover cuts, leave) | `the-works-v2-{labs,studio,robotics,robotics-solo}-{build,idle,hover,reduced}.mp4` |
| All three cards side by side: build, idle, and the same hover script in each card in turn | `the-works-v2-all-build.mp4`, `-all-idle.mp4`, `-all-hover-{labs,studio,robotics}.mp4` |
| Stills at rest, 1440 and 390 (with full-page versions); Robotics robot-only | `the-works-v2-rest-{1440,390}.png`, `-full.png`, `-robotics-solo.png` |
| The silhouette test | `the-works-v2-figure-silhouette-{1440,390}.png` |
| Real-time timing and the first-frame check | `the-works-v2-perf.json` |

**What the prototype is not:** the build. It has no planner collision checks, no stills pipeline, no ready gate and no `Surface` host, it doesn't stop its loop at rest, and it allocates every frame. It is laid out to the band's width rather than to section 2's fixed frames.

## 18. Critique of the captures

Method: dual-agent `/impeccable critique` (A: design review of the stills, the silhouette sheets and frames sampled from every video; B: the detector on the live prototype at 1440 × 900 and 390 × 844 and on `apps/morad/app/_hero`, plus browser checks). It ran on the first captures; the fixes below were then made and everything was recaptured.

**Score (first pass):** 14/24 (58%, Acceptable). Four heuristics were n/a for a decorative band inside link cards (3 user control, 7 flexibility, 9 error recovery, 10 help). The scores: status 3, real world 2, consistency 2, error prevention 2, recognition 3, aesthetic 2.

**The founder's four checks**

| Check | Verdict (first pass) | After the fixes |
| --- | --- | --- |
| All three cards behave alike | **Partial.** The person behaves identically: the same hover-in, the first-frame response, the arm down about 0.6 s after leave, the same reduced-motion cut. But Robotics' *work* answers later than the other two (120 ms rest, then the planner, then a 0.6 s strip), and Labs and Studio performed the identical reach at the same moment in the build, which read as cloned | Studio's demonstration now runs 0.35 s after Labs'. Robotics' later answer stays: a robot planning is slower than a hand moving a screen, and the person's own response is the same in all three. **Open for the founder** |
| Each work nameable at a glance | **Fail for 2 of 3.** Labs read as "a molecule model or a desk fan"; Studio passed as screens but the person didn't look like they were *arranging* them; Robotics' rough patches read as stains or mould, and at 390 the person merged into the wall | Labs now tilted 80° with rest explode 0.18: four rotor circles around a body, which reads as a quadcopter (`the-works-v2-rest-1440.png`). The wall's gaps were cut back (threshold 0.47 → 0.36) and there is floor between the person and the wall. Studio's rest pose is unchanged. **The cold test decides** |
| The figure reads as a person | **Pass, with a caveat.** Every pose in the silhouette sheets reads as a person, not a robot or a glitch. It leans towards a mannequin or crash-test dummy (ball head, capsule limbs, a slightly sway-backed rest pose) | Unchanged. A softer neck and torso join and a straighter rest stance are the next refinement |
| Nothing imitates a film's look | **Pass, one risk.** No glass HUD, glow or costume. The closest thing to a "hologram workshop" was the floating drone tinted 50% Labs Blue with mono labels | The tint was cut to 35% |

**Priority issues and what happened**

1. **[P0] The robot reached into the person.** With the cursor resting on the person, the clamp let the pad reach their hip (in `robotics-reduced.mp4` at 2.0 s). For a construction-robotics company this is the worst possible picture. **Fixed:** the worked area now starts 96 units clear of the person, and the target mark stays there too. Verified with the cursor on the person.
2. **[P1] Labs did not read as a drone.** **Fixed** as above, and labels can no longer stack (16 px minimum gap).
3. **[P1] The Robotics wall and person didn't read.** **Partly fixed** (fewer gaps, floor between the person and the wall). The reviewer found the robot-only variant cleaner. That is the founder's choice (section 19).
4. **[P1] Studio against "no fake UI" (`PRODUCT.md`).** The reviewer does not accept section 16 issue 4's reasoning without an explicit, recorded waiver from the founder. **Open for the founder.**
5. **[P2] The cursor is "the hand" only within reach.** Over the hover script the hand is at the cursor for under half of the time (over the card text it reaches to the band's top; far right it points). The reviewer asks to prototype the waist-up, twice-as-large figure before the cold test, not after. **Open for the founder** (section 16, issue 1).

**Detector and browser evidence (B)**

- **Detector on the live page:** 4 findings at 1440 and 3 at 390. All are false positives for the band: `tiny-text` on the prototype's dev panel; `overused-font` and `italic-serif-display` on fonts pinned by the plans; `repeating-stripes-gradient` on `body`. On the hero markup: 9 design-system advisories in `Hero.module.css`, none in the band.
- **Browser checks, at both viewports:**
  - No console errors.
  - Each canvas has `pointer-events: none`, sits under `aria-hidden`, and is not focusable.
  - The card link is the only focus stop in each card.
  - The band starts 8 px below the subdomain row in every card, and nothing drawn overlaps the card text.
  - Labels are 9.42:1 at full opacity. They dip below 4.5:1 only while fading in or out, which is acceptable for `aria-hidden` decoration.
- **Not run:** the live-server overlay (read-only run).

**Other notes from the review**

- 4× CPU throttling is not a phone. `perf.json` at 4× shows frame-time spikes (the p99 and max values), so the build has to be measured on a real mid-range phone.
- In the hover script the robot sometimes chases a wandering cursor without catching it before it moves on.
- The silhouette sheet's "turned, other side" label overlaps the head. This is a harness-only issue.

## 19. Open for the founder

- **Robotics with or without the person** (section 1). Recommendation: with. The shared figure is what makes the three cards one idea, and pointing is the clearest gesture of the three.
- The cold test's result decides whether the works are built.
- Section 16, issue 1: hand-at-the-cursor-or-point (as built) versus a waist-up person drawn twice as large.
- Whether the works should be in the first screen at 1440.
