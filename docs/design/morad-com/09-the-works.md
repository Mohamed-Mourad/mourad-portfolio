# 09 · The works

Status: **v6 (prompt 12, 27 Nov 2026): every figure cropped at the waist; Labs and Robotics recomposed to Studio's craft; key-beat stills and loops pending the founder's review.** The scenes (section 5) are v3's (prompt 09); where the v4 poses change a scene, section 6 says so. Nothing is built into the app. v1 (prompt 07) and v2 (prompt 08) are kept where they still hold; what they replaced is in section 14.
Direction: pinned (`docs/plans/`, `docs/design/`, `DESIGN.md`). `seed: none (pinned)`. Skills used: `impeccable shape` (no discovery round: prompt 09 is precise and the direction is pinned), `emil-design-eng`, `animate` and `choreograph` for the beats, `impeccable critique` on the captures (section 17).
Numbering: 05–08 are the archived creature specs (`docs/archive/creatures/`), so this spec takes 09.

## 1. The idea

> The lines that fall from the MORAD letters continue into each card and build that arm's work, in the same engraved line language. **One team:** the same person appears in all three cards, building three kinds of thing.

The hero says "One team. Three ways to *build*." The first time a card comes into view, the bars of light fall from the letters and engrave a scene into it. From then on, each card plays **a short scripted scene on a loop**: the same vague human presence makes that arm's kind of thing. **Nothing answers the cursor** (the founder's decision after v2; section 14). The work carries the story; the person is a presence beside it.

| Card | The scene (one loop) | The key beat (also the still and the reduced-motion frame) |
| --- | --- | --- |
| **Labs** (12.0 s) | Seated at a bench, the person plugs a jumper wire onto a small single-board computer's header. The board's LED comes on, and the laptop it's cabled to comes alive: a terminal scrolling, columns of 1s and 0s flipping, a progress bar filling to done. They lean back, then reach in to rewire | The laptop screen alive, the wire in hand (3.4 s) |
| **Studio** (13.2 s) | Standing at a floating wireframe screen, with a gesture the person makes code appear out of thin air between their hands; a second gesture condenses it into a component (a card), which they place into the wireframe's next empty slot. Three components fill three slots, then the wireframe clears | The second component arriving in its slot, the person mid-push (7.22 s) |
| **Robotics** (12.6 s) | Holding a tablet, the person taps it; the concept robot rolls one strip along the wall and sands it from rough to smooth, bottom to top, throwing dust; it retracts; the next tap. Labelled **Concept** | The robot mid-strip, dust falling, the tablet raised (7.1 s) |

What a visitor should take from a still at 1440 or 390, in two seconds: Labs, "someone building and testing hardware"; Studio, "someone building an app screen from code"; Robotics, "a robot finishing a wall, directed by a person". The cold test (section 13) checks this.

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

**The person's place.** In every card the person stands or sits on the left of the band. The work owns the middle and right: the laptop screen, the wireframe, the wall strip. The person is drawn a little lower in tone than the work.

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

**Additions from v2 and v3**

- **Solid versus projected.** The bench, the board, the laptop, the wall and the robot draw at the normal line weight. Floating, "projected" things draw thinner and brighter: the wireframe, the code and the components. This uses `LinesParams.weight`; the mask's g channel carries the weight, 0.5 for normal and 0.22 for projected.
- **The person** (v5) is not engraved. It is a flat silhouette drawn over the engraving and filled with the hero's line at twice the scene's density (a line every half period), at one tone, 0.62 of the ink (section 6).
- **Screens are texture, not content.** Terminal lines, code and interface parts are bars and blocks at least one line period wide (3.6–4.4 px). Finer detail breaks into noise. Binary is drawn as tall marks (1) and short pairs (0), because a glyph at 4 px per line would not read.

## 4. How the lines enter the card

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

**In v3** this happens **once**, the first time each card is at least 20% in view. The columns fall (0–0.6 s), the scene's opening frame engraves outward from the nearest column (0.4–1.4 s), the light leaves (1.2–1.8 s), and then the loop runs from its start. It never replays.

## 5. The three scenes

Each scene is a pure function of loop time: every frame is computed from t alone, with no state carried between frames. That is what makes the loops seamless (the first and last frames are the same), lets them be offset in phase, and lets Stop motion and reduced motion jump to the key beat. The three loops run 12.0, 13.2 and 12.6 s and start at phases 0, 4.4 and 10.1 s, so they never move in step. (At 8.1, Robotics' 4.2 s strip and Studio's 4.0 s component lined up and the two pushed in unison; section 17.)

### Labs: wiring a board (12.0 s)

**v6 composition (prompt 12).** The main subject is **the laptop's screen**: large, near the centre of the band, open and turned 16° toward the person, so we look at it past their shoulder.

- **The screen** is drawn as crisp marks, not engraved, so it stays legible as activity at 240 px:
  - A terminal block scrolls (a prompt mark and an indented line of code-shaped marks per row).
  - Beside it runs a column of literal 0s and 1s, flipping.
  - Under them, a progress bar fills to done in Labs Blue.
- **The person** sits with their back to us at the left foreground, upper body only. Their head and shoulders are above the bench's edge, and the figure is cut by that edge, so there is no chair and no legs.
- **The board** is a small single-board computer on the bench beside the laptop, nearer to us: a plate, a chip, a pin header (its pins engrave as a row of bright dots), ports, and a status LED (Labs Blue when on).
- **Three jumper wires** run from the header to the laptop's side. They are clean curves drawn as crisp strokes; engraved, they would be dotted arcs. The third is the one the person plugs on.
- **The bench** is one top surface with an edge, in perspective, running out of the frame on both sides. It has no legs.
- **The accent** appears only on purpose: the LED and the progress bar.

**The beats (unchanged from v3):**

| t (s) | The person | The board | The laptop screen |
| --- | --- | --- | --- |
| 0.0 | Leaning in; the right arm reaching sideways to the board, the third wire in hand | LED off | Idle: a blinking cursor block |
| 0.0–0.7 | The hand moves down: plugs the wire on | The wire's end meets the pin (0.65) | |
| 0.75–0.9 | Holds | **LED on** | |
| 1.0–1.4 | Holds | | **Wakes** |
| 1.4–7.8 | Holds the wire to 4.4, then the arm comes back to rest, watching | | **Alive:** the terminal scrolls, the 0s and 1s flip at 5 Hz, the progress bar fills from 2.0 to 7.6 |
| 7.6–10.4 | Leans back for a beat (8.6–9.8) | | **Done:** the bar full |
| 10.4–10.6 | Leans in; unplugs | **LED off** | Sleeps (10.4–11.0) |
| 11.3–12.0 | Back to the opening pose, wire in hand | | Idle cursor |

### Studio: from code to component (13.2 s)

The wireframe (168 × 104 cm, floating, turned 10° toward the person) has a header bar and three empty slots, drawn as outlines; their horizontal edges break into dots, which reads as a wireframe. A component is a card with an image block (and a round mark), two text bars and a button. There are no words and no real product's layout.

Each component takes 4.0 s; component c starts at 4c:

| t in the cycle (s) | The person | The code and the component |
| --- | --- | --- |
| 0.0 | At rest, arms down | |
| 0.0–0.7 | **Gesture 1:** the hands rise and open, one above the other, in front of the chest | |
| 0.75–1.9 | The hands spread a little | **Code appears** line by line between the hands: 7 lines, real structure (an opening line with a bracket mark, nested lines indented one and two levels, closing bracket lines), no readable words |
| 1.9–2.35 | **Gesture 2:** the hands squeeze together | **Condenses** (2.0–2.5): the code shrinks and the component card forms in its place (2.2–2.6) |
| 2.35–3.3 | **Places it:** the near arm pushes toward the slot | The card flies to the next empty slot on a slight arc (2.75–3.3); the slot fills with a short Studio Coral flash |
| 3.3–4.0 | Back to rest | |

After the third component (12.0 s), the filled slots fade out from 12.1 to 12.9 and the wireframe is empty again at 13.2, so the loop closes.

### Robotics: a strip at a time (12.6 s)

**v6 composition (prompt 12).** The main subject is **the robot finishing the wall**.

- **The robot** is a readable machine built from clean hard-surface planes, lit by face only (no contour term, so no swooshes): a wheeled base with a top plate, a vertical column, a two-segment arm, and a flat tool head pressed to the wall. A small status light on the column carries the Robotics accent on purpose.
- **The camera** looks from the front-left (yaw −36°), so the arm reads in profile as it reaches the wall.
- **The wall** is a calm, even surface:
  - Rough plaster is a light, even broken-line texture: columns 2.5 cm wide, each broken at a steady 9 cm rhythm from its own offset. There are no blotches and no noise.
  - The finished strip is continuous lines at twice the wall's tone, growing upward exactly where the tool has passed.
  - The wall is dimmer than in v3 (tone 0.15), so the robot is the brightest thing.
- **No dust.** The motes were stray marks; the growing strip shows the work.
- **The person** stands at the left, three-quarter from behind, turned toward the robot, upper body only (cut by the band's foot), with the head bent to the tablet; they glance up while the robot works. The tablet is a crisp flat rectangle held in both hands at chest height, at an angle, with a small control layout and no text: three cells (the strips: two done, one current), a bar, and a round active control in the Robotics accent that swells on the tap.
- **Concept** stays.

**The beats (unchanged from v3):** each strip takes 4.2 s.

| t in the strip (s) | The person | The robot | The wall |
| --- | --- | --- | --- |
| 0.0–0.4 | Taps (the active control swells) | Parked | |
| 0.4–1.6 | Watches | Rolls one strip along; the view travels with it, so the wall slides by | |
| 1.6–2.0 | Glances up | The arm reaches the strip's foot | |
| 2.0–3.7 | Watching | The tool works the strip bottom to top (34 → 150 cm) | The finished strip grows under the tool |
| 3.7–4.2 | Back to the tablet | Retracts, parks | The strip is done |

The wall's texture repeats every three strips (100 cm), so the 12.6 s loop is seamless. The wall runs behind the person: the figure is opaque (section 6), so it reads as one mass in front of it.

## 6. The figure

**v6 (prompt 12): upper body only.** No figure shows hips, knees, legs or feet. Each one is cut at the waist: by the band's foot (Studio and Robotics), or by the bench's front edge (Labs). Studio's figure is cropped the same way, so all three match. Every figure is now framed in screen terms: its waist sits on the cut line, at 1.5 px per cm in Studio, 1.45 in Robotics and 1.7 in Labs, nearer to us. Between its fill lines the figure paints the card's ground, so it is opaque and reads as one mass even in front of the engraved wall.

**The craft rules every card now follows** (prompt 12, after Studio):

- crisp edges and consistent line density;
- props built from clean planes in correct perspective;
- thin, curved or small things (screen content, wires, the tablet and its controls) drawn as crisp marks, never engraved into dots;
- no stray marks, dots or noise textures;
- few elements, generous negative space, and one obvious main subject per card.

**v5 (prompt 11): a crisp, readable silhouette; the abstraction is in the fill, not the edge.** v4's dissolving bars and v3's soft silhouette are in section 14.

- **The shape.** One simple, flat silhouette, like a pictogram or a stencil: head, shoulders, torso and limbs merged into one clean shape with a sharp edge. There is no outline stroke, no inner detail, no shading, no visible joints and no face. The head is a plain circle on a short neck, and the hands are simple mitten ends.
- **The fill.** Dense, even vertical lines: the hero's own line, packed at twice the scene's density (a line every half period, each about 0.28 of a period wide). The figure reads as one solid mass against the engraving. The tone is the same across the whole shape: 0.62 of the ink, clearly readable on the card's ground and a step below the work (the laptop screen, the component, the wall strip).
- **The edge.** Anti-aliased over one device pixel and computed exactly from the shape, so there is no noise, flicker or jitter. It moves only when the pose moves.
- **Motion.** The shape changes smoothly between authored key poses (smootherstep): an arm out, an arm back, a lean. A slow breath tilts it about half a degree. It never breaks into parts, because the joints are blended (a 2.5 cm smooth union) and nothing is drawn per segment.
- **How it's made.** A union of tapered capsules from a 2D pose (angles, or wrist targets solved by two-bone IK in 2D), evaluated per pixel as a signed distance field in screen space, after the engraving. Props in front of the person (the Labs chair back, the Robotics tablet) are cut out of it, so they read in front. Code: `scripts/mockups/the-works/v5/figsil.js`.

**The poses**

| Card | Pose |
| --- | --- |
| **Labs** | Seated with their back to us, facing the laptop; we look over their shoulder. Head and shoulders above the bench's edge, cut by it (v6: no chair). The right arm reaches sideways to the board's header; the arms hang straight, out of view below the edge, when not reaching. The laptop and the board stay in full view |
| **Studio** | Standing side-on, as in the previous round. One arm is stretched toward the code and the wireframe, the other lower. No radiating lines from the hands: the code carries that moment |
| **Robotics** | Three-quarter from behind, turned toward the robot, upper body only. The tablet is held at chest height in both hands, with the head bent to it; the head lifts to glance at the robot while it works. The tap is a small movement of the near hand |

**The tests, in the order prompt 11 set**

1. **Each pose as a plain solid white silhouette, alone, at card size:** `screens/the-works-v5-solid-{labs,studio,robotics}-{1440,390}.png`. All three read as a person. Two shapes were fixed on this test before any lines were added. The Labs back view had a bulging shoulder bar and a winged resting arm; it now has a tapered back, a rounded shoulder line and straight hanging arms. The Robotics stance read as mid-stride; the far leg now eases instead of stepping.
2. **The same poses with the line fill, in their scenes:** `the-works-v5-lines-{labs,studio,robotics}-{1440,390}.png`.
3. **One 6 s loop of each card at 60 fps** (the figure's gesture, the props at the key beat): `the-works-v5-loop-{labs,studio,robotics}.mp4` and `the-works-v5-loop-all.mp4`.

## 7. How the figure is built: the technique decision (and the engine)

**Decision (v5): a 2D stencil silhouette (a union of capsules, as a signed distance field), drawn over the engraving and filled with half-period lines. The props stay 3D and engraved.** This is v3's shape technique with a sharp edge and a flat, dense line fill in place of v3's soft, shaded, engraved fill, drawn by v4's overlay path so that the fill can be denser than the engraving's period.

The evidence is the three test sets in section 6. The solid silhouettes prove the shape alone reads as a person, before any fill. The earlier techniques and why each failed are in section 14.

**The engine is unchanged:** raw WebGL2 through `@morad/render`. v2's numbers are in section 14.

## 8. Running rules

- **No cursor interaction in the band.** The card keeps its own hover feedback (the grid border and the card's light), and a click navigates. Nothing in the band is focusable; the canvas is `pointer-events: none`.
- **What plays when:**
  - A scene loops while its band is at least 20% in view.
  - It pauses off screen and in a background tab, and resumes where it was (time only advances while it plays).
  - Measured: 0 draws in 2 s with the bands off screen (`the-works-v3-perf.json`).
  - Cards not hovered draw at 30 fps; the hovered card draws at 60. Time advances at the real rate either way.
- **Stop motion** (WCAG 2.2.2) covers the loops, because they run longer than 5 s. **The control stays** (v1 had decided it could go; that is reversed). When stopped, each scene **settles to its key beat**: it moves the short way round its loop to that frame over 0.8 s on `--ease-out`, then draws nothing more. Playing again continues from the key beat. In the build the scenes join `@morad/render/motion` (`joinMotion`, with `stopping()` true while settling); the prototype follows the page's own button through its `data-motion` attribute.
- **Reduced motion:** the key-beat frame only, drawn once. No entrance, no loop.
- **Touch:** the same loops while in view, with the same pausing.
- **The entrance** (section 4) plays once per card; scrolling away and back resumes the loop, never the entrance.

## 9. The robot: kinematics, planning and its invariants

Units are scene units ("u", the robot's concept scale; nothing on the page states a size).

- **Chain:** turret yaw ±150°, lift 0–40 u (prismatic), shoulder pitch −30° to +110°, elbow pitch −150° to 0°, wrist pitch ±120°, wrist yaw ±90°. Upper arm 84 u, forearm 72 u, wrist 16 u, pad 26 × 26 × 4 u.
- **Limits:** yaw 90°/s; lift 30 u/s; shoulder and elbow 120°/s; wrist 180°/s. Accelerations at 4× each speed per second. Approach and retract are along the wall normal, at 40 u/s or less, over the last 12 u.
- **IK:** closed form. Turret yaw points the arm plane at the wrist centre. Shoulder and elbow solve the planar two-link problem, elbow up preferred, then the least joint travel. Wrist pitch and yaw lay the pad flat to the wall (normal within 2°). Unreachable targets are clamped to the nearest reachable point inside the wall's worked area.
- **Collision model:** an oriented box for the base; capsules for the mast (r 7), upper arm (6), forearm (5) and wrist (4); a box for the pad. Planes for the wall and the floor.
- **Planner:** retract 12 u along the normal, then a synchronised trapezoidal joint-space transit to a pre-contact pose 12 u off the wall, then approach. The path is checked every 0.5° of the fastest joint (and at least every 1 ms of motion). If a segment fails, insert the park pose as a via-point and re-plan once. If that also fails, or 2 ms of compute is spent, the robot does not move and the target mark dims to 40%.
- **Invariants** (`node:test`, no GL; 10,000 seeded random targets and 1,000 seeded pointer paths, plus the Robotics script of section 5):
  1. No link other than the pad is ever closer than 2 u to the wall; the wrist no closer than 1 u. The pad reaches 0 only in contact, and never goes past the wall.
  2. No non-adjacent pair of links is ever closer than 1.5 u. Nothing goes below the floor.
  3. Every joint stays inside its limits, speeds and accelerations, sampled at 1 ms.
  4. In contact, the pad's position error is 2 mm-equivalent (0.2 u) or less, and its normal is within 2° of the wall's.
  5. The finished area only ever grows, and only where the pad has touched.
  6. The schedule's three passes and the park end by 4.9 s.

In v3 the robot's motions are scripted (roll, approach, a vertical pass, retract, park). The invariants above still apply to that script, and the build tests it.

## 10. First paint, stills and failure

- **Stills:** the rest frame of each work, rendered by the live renderer itself (a `scripts/works-stills.mjs`, like the creatures' was), for each frame width × line period: 360 at 1× and 2×, 288 at 1× and 2×, 312 at 2× and 3× (the 3 px period). AVIF and WebP, picked by `<picture>` media queries, never resampled. Expect 10–25 KB each, with one per card loaded. They are regenerated whenever a work, a token it reads or the band changes, and never drawn by hand.
- **Boot:** an inline script before first paint sets `data-works="build"` on `#arms` when a build can play (no reduced motion, WebGL2, no Save-Data). That hides the stills, so the band starts as the card's surface and the build has something to build into. Without script, with reduced motion or without WebGL2, the still shows: the finished work.
- **Failure:** a lost context, a failed program or a missed ready gate removes `data-works` and shows the still. There is no error state.
- **Loading:** the works chunk is fetched after the hero's entrance (1200 ms) and idle, on every device. On touch, the GL context is created only once a band is within 200 px of the viewport, so the first load does no WebGL work (the creatures' TBT lesson, archived 06 §9).

In v3 **the still is the key beat**, the same frame reduced motion draws.

## 11. Budgets

| | Budget |
| --- | --- |
| JS before WebGL | unchanged: under 200 KB (now 173.7 KB); the works add nothing to the first load |
| LCP | unchanged: under 2.0 s on a mid-range phone over 4G. Stills are lazy except the first card's on phones |
| Works code, gzipped | `@morad/render` 12 KB or less; each work 14 KB or less; the robot's planner 6 KB or less |
| Main thread per frame (during build or hover) | p95 under 2 ms for one card; under 4 ms with three building at once; no long task over 50 ms from works code |
| At rest | zero rAF, zero timers |
| GL contexts | at most 3 for the works, plus the hero's 1 |

**Measured in the v3 prototype** (`screens/the-works-v3-perf.json`; three loops in view, 1440 @2×, real time; Intel Arc 140T via ANGLE; the mouse resting on Studio for the middle 4 s):

| | normal CPU | 4× CPU throttle |
| --- | --- | --- |
| Main thread per frame, p95 | **0.6 ms** (inside the 4 ms budget) | **4.7 ms** (just outside it; 8.1 ms before the critique fixes) |
| Main thread per frame, max | 1.4 ms | 10.1 ms |
| Draws in 2 s, bands off screen | 0 | 0 |

The prototype rebuilds its draw lists and matrices every frame. The build must meet the budget on a throttled run and on a real mid-range phone before it ships.

## 12. Accessibility

The work is decoration of a link whose name already says everything, so it is `aria-hidden` and not focusable. All three cards keep their accessible names. Labels and the Concept tag are visual only (Soft Ink on Shell Black is about 9:1). Hover never moves anything the keyboard can reach. Reduced motion: sections 5 and 8. Forced colors: the band hides, as the world did.

v3 adds no interaction. The loops obey Stop motion and reduced motion (section 8).

## 13. The 10-second cold test

The kit is `docs/design/morad-com/09-the-works-cold-test.md` with the one-page sheet `the-works-cold-test-sheet.html`. The v3 stimulus is `screens/the-works-v3-key-1440.png` (the key beats), or the video `the-works-v3-all.mp4`. It asks "What does each part of the company do?" and "What is the person doing in each card?"

## 14. Replaced

### v5's full figures and the v3–v5 Labs and Robotics compositions (prompt 12)

The founder's review of v5: "Better, and Studio is now the quality standard. Labs and Robotics need a major polish to match it, and no figure shows hips or knees."

- **Full figures** (legs and feet; a chair under the Labs figure) became upper bodies cut at the waist.
- **Labs** was replaced:
  - What it was: a long bench on legs, a small laptop at the right, a board between, a sensor module, a USB cable, and engraved wires (which came out dotted).
  - What it is now: the laptop as the large main subject, a bench top with an edge, and crisp wires.
- **Robotics** was replaced:
  - What it was: an engraved swoosh-lit arm, dust motes, a blotchy rough wall, and a small tablet with a yellow slash.
  - What it is now: a machine of clean planes lit by face, a calm wall, no dust, and a crisp tablet with a simple control layout.
- Code for the replaced version: `scripts/mockups/the-works/v5/`. Captures: `screens/the-works-v5-*`.

### v4's figure: the dissolving lines (prompt 10)

**Why it failed.** The founder's verdict: "At card size you can't make out a person at all. That's my direction's fault, so reverse it. The figure needs a crisp, readable silhouette; the abstraction belongs in the fill, not the edge." The cause: a person is recognised by their outline. v4 removed the outline on purpose (thresholds that dissolved every edge, bars that broke into runs, fades at the top and the floor), so at 240 px nothing was left to recognise. A loose cluster of lines, with a few leaning bars for arms, was all there was.

What it was:

- Vertical bars on the engraving's columns, drawn over the engraving from a soft density field of rotated Gaussians.
- Per-column drifting thresholds, half-period bars in the core, fades at the top and the floor.
- Arms of three to five leaning bars.
- Code: `scripts/mockups/the-works/v4/figurebars.js`. Captures: `screens/the-works-v4-*`. Its poses (Labs over the shoulder, Robotics three-quarter from behind) carry over into v5.

### v3's figure: the soft silhouette (prompt 09)

The founder's review of v3: "The scenes are more interesting, but the figure is still too literal: a filled 3D body with shading, a head and feet. Make it far more abstract: a person made only of dense lines. Also change two of the poses, so the three cards don't look like one figure copied three times."

What it was:

- A smooth union of 15 tapered capsules (blend radius 9 cm) from authored 2D key poses, evaluated as a signed distance field and filled by the striation lines.
- Softer at the contour, with a 4–7 cm knockout ring.
- Seated side-on in Labs; standing side-on in Studio and in Robotics.
- Code: `scripts/mockups/the-works/v3/figure2d.js`. Captures: `screens/the-works-v3-*`. The v3 scenes, its running rules and its critique stay in this spec (sections 5, 8 and 17), and the full scenes will be redone on the v4 figure.

### v2: the person answering the cursor (prompt 08)

The founder reviewed v2's captures and replaced it:

1. **"The figure is too literal.** Its visible joints, segments and body parts make it read as a mannequin. It should be a vague human presence: a soft, continuous silhouette with no joints, no limb segments and no anatomy." (v2's critique also found it "leans mannequin or crash-test dummy".)
2. **"Drop the cursor interactions.** They did more harm than good. Each card plays a scripted scene: what the person does is authored, not driven by the pointer." (v2's critique: the hand was at the cursor for under half of any real hover, so the idea was really "a person who gestures at your cursor", and Robotics answered later than the others.)

What v2 was, for the record. Its prototype is still runnable with `WORKS=v2 node scripts/mockups/the-works/preview.mjs`, and its captures are `screens/the-works-v2-*`.

- **The idea:** the cursor is the person's hand. Labs, a drone pulled apart, its parts naming themselves. Studio, a phone, a dashboard and a chat panel moved by the hand. Robotics, the person points and the robot plans its pad there (with a robot-only variant).
- **The grammar:**
  - A critically damped hand follow (ω 20 rad/s, 100 ms lag).
  - Two-bone IK in 3D, a lean of up to 15°, steps within a lane, and pointing past reach.
  - The arm lowers on leave (ω 8); reduced motion cut to the "hand at the cursor" pose.
- **The figure:** 17 joints driving rigid tapered capsules and ellipsoids in 3D, with a contour term.
- **The engine decision, with numbers** (still standing):

  | Option | On touch | Notes |
  | --- | --- | --- |
  | three.js, skinning subset | 135.8 KB gz | 159.5 KB gz with `GLTFLoader` |
  | v2's figure in raw WebGL2 | 5.4 KB gz | v2's whole prototype: 19.7 KB gz |

  So: raw WebGL2 through `@morad/render`, with no skinning, no three.js and no asset.
- **v2's critique:** 14/24. Its P0 (the robot's pad reaching the person) was fixed in v2. It's recorded in `.impeccable/critique/` and in git (`667b410`).

### v1: three different cursors (prompt 07)

The founder replaced v1's Labs and Studio for two reasons:

1. "All three cards must be interactive the same way, or none."
2. "The Labs board and the Studio workflow graph beside the interface are hard to identify."

v1 was a circuit board with a probe cursor, an interface plus an AI workflow graph, and the robot with a target mark. Its full text is in git (`a524496`), and its screenshots are `screens/the-works-*` without a version tag.

## 15. Issues

### With prompts 07 and 08, still open

1. At 1440 × 900 the band sits below the fold, so the stimulus is scrolled to the cards. Whether the first screen should show the works is the founder's call.
2. The Robotics **Concept** label is required by `PRODUCT.md`; DESIGN.md makes the exception explicit.

### With prompt 12

1. **The jumper wires are short** in this composition. The board sits right beside the laptop and below the reaching arm, so most of each wire's length is behind the hand and arm. They are clean curves, and the third visibly leaves the hand in the wiring beat, but they're a small detail. Moving the board to the far side of the laptop would show them whole, but then the reach would cross the screen, the main subject. This is left as is.
2. **The figure at 1×.** At 1440 @1× the half-period fill (a line every 2 px) reads as an even grey mass rather than visible lines. At 2× and 3× the lines resolve. That is the intended "one solid mass"; the lines are the texture up close.
3. **The Robotics view still travels** (the wall slides as the robot rolls), as in v3. With the figure opaque in front of a full-width wall, the prompt 10 conflict (a fixed wall end) no longer arises.
4. **Studio's code** now sits lower and larger (1.9×), at the cropped figure's hands. The founder's earlier "too small and too sparse" note is addressed by size; the line count (seven) is unchanged.

### With prompt 11

1. **"About twice the density" of the hero's line.** At half the period, lines as wide as the hero's (half a period) would merge into a solid fill. The figure's lines are therefore about 0.28 of a period wide, two per period, so they stay lines at 1× and at 3×.
2. **Props in front of the person** (the chair back, the tablet) are engraved 3D, while the figure is drawn after the engraving. They are cut out of the figure so they still read in front. The build needs the same.
3. **At 390 px, the Robotics tablet's edge just touches the wall's start.** The wall's start is a fixed distance from the figure in world units, and the band is narrower. It is fixed when the scenes are redone (the wall's start will be set in screen terms).
4. **Still open from prompt 10:**
   - The Robotics travelling view against a wall that starts beside the figure.
   - The review's scene fixes: the Labs screen at the key beat, the Studio code bigger and denser, the rough wall calmer.

   Both wait for the scene redo after the figure is approved.

### With prompt 10

1. **"The same line, period and ink as the light falling from the MORAD letters" versus "the lines crowd together".** At one bar per period the figure could never be denser than the wall's engraving. The core therefore adds hairline bars at the half-period. That is the only place the figure breaks the period, and it is what lets it read against an engraved background.
2. **"Leaning bars."** The engraving can only draw vertical lines, so the figure isn't engraved: it is drawn as bars over the engraving (section 7). Its vertical bars still sit exactly on the engraving's columns.
3. **Labs "over the shoulder" needs the scene recomposed**, not just the figure: the camera now looks past the person at a laptop that faces us. The v3 Labs scene's props, timings and beats carry over; only their layout changed.
4. **Robotics "never overlapping the wall"** conflicts with v3's travelling view, in which the wall runs the full width and slides as the robot rolls. In the pose stills the wall starts 100 cm right of the figure. While the wall's texture slides, that fixed end is a contradiction. It is resolved when the full scenes are redone: either the view stops travelling (the robot works three strips and the loop ends on a wipe), or the wall's end travels too.
5. **The other fixes in the same review** (the Labs screen alive at the key beat, the Studio code bigger and denser with the placement as the clear moment, the rough wall calmer, the tablet clearly visible) belong to the full scenes, which prompt 10 orders after the figure's approval. Two are already partly in: the tablet is at hero scale and clear of the figure, and rough plaster has been broken hairlines since v3's fixes.

### With prompt 09

1. **"Hacker activity" and "columns of ones and zeros" at 240 px.** A glyph needs at least 3–4 line periods, and the laptop screen is about 60 px tall at 1440, so literal 1s and 0s would turn into noise. The bits are drawn as tall marks (1) and short pairs (0) in columns. The prompt allows this ("simplify until it does"); the prompt's wording suggests literal digits.
2. **"Columns of ones and zeros"** next to a terminal is very close to the falling green code of a well-known film. The columns here **don't fall**: the cells flip in place. They are in ink and Labs Blue, never green.
3. **"Seamless" plus "moves on" in Robotics.** A robot that finishes strip after strip can't return to its opening frame unless something resets. Here the view travels with the robot and the wall's texture repeats every three strips, so the picture loops exactly. The cost: the person walks a step with the view while the wall slides behind them, which reads as tracking. The alternative (the robot rolls back, the wall turns rough again) would be a visible cheat.
4. **Stop motion.** v1 decided the control could go once nothing ran longer than 5 s. v3's loops do, so the control stays (prompt 09 says the same).
5. **"Readable on a 390 px phone"** is met by scale, not by the line period: the props are drawn at "hero scale" (the board at 1.6 times real size, a 76 cm laptop screen). A literal-scale board would be about 16 px across.
6. **"60 fps captures from real hardware."** As in v2, the videos are frame-exact renders on this machine's GPU (the Intel Arc 140T, via ANGLE), not screen recordings; real-time timing is measured separately. No phone was tested.
7. **The prompt's "09 section 10" (budgets) and "section 7" (technique)** referred to the old numbering. In this revision they are sections 11 and 7.

## 16. The prototype and the captures

**Run it:** `sh scripts/review/serve.sh`, then `node scripts/mockups/the-works/preview.mjs`, then open http://localhost:4320. It injects `scripts/mockups/the-works/v3/` into the running app's cards (dev only; nothing in the app changes). The three cards are at real size, side by side, looping. The page's own **Stop motion** button settles them to their key beats. Keys: **M** reduced motion, **P** stop/play, **T** the technique test. Query: `?reduced`, `?technique`.

**v6** (prompt 12): `node scripts/mockups/the-works/preview.mjs` serves v6 by default (`WORKS=v5`, `v4`, `v3` or `v2` for the earlier ones). Captures (`node scripts/mockups/the-works/capture-v6.mjs`):

- Key-beat stills: `the-works-v6-key-{1440,390}.png` (the three cards) and `the-works-v6-key-{labs,studio,robotics}-{1440,390}.png`.
- One full loop of each card at 60 fps: `the-works-v6-loop-{labs,studio,robotics}.mp4`.
- The three together: `the-works-v6-loop-all.mp4`.

**v5** (the stencil figure): `?poses` (or key **O**) plays each figure's 6 s gesture loop with the props at the key beat, and `?solid` shows each pose as a plain white silhouette alone. Captures: `node scripts/mockups/the-works/capture-v5.mjs` writes `the-works-v5-*` (section 6). v4's are `capture-v4.mjs` and `the-works-v4-*`.

**v3 captures** (`node scripts/mockups/the-works/capture-v3.mjs`), all in `docs/design/morad-com/screens/`, 60 fps at 1440 @2×:

| What | Files |
| --- | --- |
| Two full loops of each card (26.4 s, each from the start of its loop) | `the-works-v3-labs-loops.mp4`, `-studio-loops.mp4`, `-robotics-loops.mp4` |
| The three together | `the-works-v3-all.mp4` |
| Reduced motion (the key beats, drawn once) | `the-works-v3-reduced.mp4` |
| Stop motion settling (playing 3 s, then the page's button pressed) | `the-works-v3-stop.mp4` |
| The technique test | `the-works-v3-technique.mp4`, `the-works-v3-technique-1440.png` |
| Stills of the key beats, 1440 and 390 (with full pages) | `the-works-v3-key-1440.png`, `-key-390.png`, `-full.png` |
| Real-time timing and the off-screen check | `the-works-v3-perf.json` |

**What the prototype is not:** the build. There is no `Surface` host, no stills pipeline and no ready gate; it rebuilds draw lists every frame; and it is laid out to the band's width rather than to section 2's fixed frames.

## 17. Critique of the captures

Method: dual-agent `/impeccable critique`.

- **A (design review):** looked at the key-beat stills and at frames sampled every 0.4–0.5 s through each loop and the Stop and reduced-motion videos. It also compared each loop's last frame with its first.
- **B (automated checks):** ran the detector on the live prototype at 1440 × 900 and 390 × 844 and on `apps/morad/app/_hero`, then checked the browser.

The review ran on the first v3 captures. The fixes listed below were then made, and everything was recaptured.

**Score (first pass): 15/24 (63%, Acceptable).** Four heuristics are n/a for a decorative band with no input: 5 (error prevention), 7 (flexibility), 9 (error recovery) and 10 (help). The scores: status 3, real world 2, user control 3, consistency 3, recognition 2, aesthetic 2.

**The founder's four checks**

| Check | Verdict (first pass) | After the fixes |
| --- | --- | --- |
| The figure reads as a person, never as a mannequin | **Partial pass.** It never reads as a mannequin or a robot: the technique test shows the 2D form has no joints, unlike v2. It drifted toward a ghost in three places. In Studio the standing legs merged into one column ("a post"). In Labs the lean-back is briefly a headless crescent. In Robotics the figure dissolved into the wall, and the wall's black blotches around the knockout read as a glitch halo | The legs blend with each other more tightly (4.5 cm) and stand apart, so two legs survive. The Robotics wall no longer has blotches: rough plaster is broken hairlines. The figure's knockout there is 7 cm. The lean-back is unchanged |
| Each scene's story reads within one loop | **Studio passes:** "someone conjures code into cards and slots them into a web page". **Labs is partial:** "someone at a desk; their laptop runs a job"; the plug-in and LED were lost inside the torso. **Robotics is partial:** "a robot arm scrubs a wall, next to a person"; rough versus finished didn't separate, and nothing showed that the person directs it | **Labs:** the board is 2.4 times real size and forward of the torso, with a larger LED halo and a Labs Blue pulse running the cable to the laptop as it wakes. **Robotics:** finished is now twice the wall's tone, against broken rough lines. The tablet is 1.8 times real size, and its current cell lights in Robotics Yellow on the tap. **The cold test decides** |
| Screens busy and purposeful, not noise | **Labs passes** (terminal, flipping bits, a progress bar). **Studio passes** (structured code lines, though small at about 40 px). **Robotics failed:** the tablet was a 6 px blip | The tablet is fixed as above |
| Nothing imitates a specific film's look | **Pass.** The bits flip in place in ink and Labs Blue; nothing falls, nothing is green and there is no blue HUD. "Code between the hands" is conceptually near a well-known film's gesture interface, but nothing visual imitates it. Low risk | Unchanged |

**Other checks**

- **Seamless loops: pass.** The PSNR between each loop's last and first frame is 64, 47 and 39 dB (Labs, Studio, Robotics). Ordinary frame-to-frame steps are 51, 43 and 33 dB, so the seams are invisible.
- **The cards never in unison: failed, now fixed.** Studio's 4.0 s and Robotics' 4.2 s beats lined up (their phases were 3.7 s apart). Robotics' phase moved from 8.1 to 10.1 s.
- **The person as focus:** in Labs the figure's mass shared focus with the laptop. The board is now larger and forward. In Studio and Robotics the work wins.
- **Key stills alone:** Studio passed at both widths. Labs read as "a person at a laptop" (fixed as above). Robotics failed at 390 as stripes and blotches (fixed: `the-works-v3-key-390.png`).
- **Capture bug:** the per-card loop videos started at each card's phase, not at the start of its loop. They are now recorded from each loop's start, and `-all.mp4` is recorded separately with the phases.
- **Documentation:** DESIGN.md still said the works "build once… then hold still". Corrected, along with its Stop motion note.

**Automated checks and browser (B)**

- **Detector, live page:** 4 findings at 1440 and 3 at 390. All are false positives for the band: `tiny-text` on the prototype's dev panel; `overused-font` and `italic-serif-display` on the plans' pinned faces; `repeating-stripes-gradient` on `body`.
- **Detector, hero markup:** 9 design-system advisories in `Hero.module.css`, none in the band.
- **Band isolation:** no console errors at either width, nor with `?reduced`. Every canvas has `pointer-events: none`, sits under `aria-hidden`, and contains nothing focusable. Each card link is one tab stop, and the band never overlaps the card text (an 8 px gap at both widths).
- **Running rules, all pass:**
  - Off screen: 0 draws in 2 s.
  - In view: about 30 fps per card.
  - Stop motion: draws stop about 0.86 s after the press, which is the 0.8 s settle.
  - Play: they resume.
  - `?reduced`: 3 draws in total, one per card.
- **Concept label:** 9.42:1 contrast.
- **Note:** the settle runs at 60 fps rather than the 30 fps throttle. That's harmless (it lasts 0.8 s) and is left as is.

**Still open**

- The Labs lean-back crescent.
- Studio's flying card crosses the filled first slot at about 2.6 s.
- Labs holds almost still for its last 0.7 s.
- Persona notes:
  - **Sam (vestibular):** a dense striped field that slides, plus a pad vibrating at 7 Hz. Stop motion and reduced motion cover it, but the control sits far from the cards.
  - **Casey (390, scrolling):** catches random phases. The key-beat still matters most for Casey.
- The review asked whether one loop on first view, then settling to the key beat, would be better: it removes the WCAG 2.2.2 burden and loop fatigue. That is a founder decision (section 18).

## 18. Open for the founder

- **Approve the v5 stencil figure and the three poses** (section 6) before the scenes are redone on it.

- The cold test's result decides whether the works are built.
- Whether the Robotics view should travel with the robot (as built) or stay fixed and let the robot leave the frame and come back.
- Whether the props' "hero scale" (a board 1.6 times real size, a 76 cm laptop screen) is acceptable.
- Whether the works should be in the first screen at 1440.
- Whether each card should play one loop when first seen and then settle to its key beat. That would remove the WCAG 2.2.2 burden and loop fatigue (from the critique).
