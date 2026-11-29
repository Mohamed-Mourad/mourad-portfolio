# 09 · The works

Status: **v7, founder-approved 27–29 Nov 2026; built (prompt 10).** Code: `packages/works` (`@mourad/works`), mounted by `apps/mourad/app/_hero/WorksMount.tsx`. The prototype it was ported from is kept unchanged at `scripts/mockups/the-works/v7/`. v1–v6 are in section 13 ("Replaced").
Direction: pinned (`docs/plans/`, `docs/design/`, `DESIGN.md`). `seed: none (pinned)`. Skills: `emil-design-eng`, `animate` and `choreograph` for the entrance and the running rules; `animation-performance` and `react-best-practices` for the build; `review-animations` on the result (section 12).
Numbering: 05–08 are the archived creature specs (`docs/archive/creatures/`).

## 1. The idea

> Each card's foot shows that arm's work being done, as a short scripted scene. **The work is the only light:** each scene is a dark room lit only by what the person is making, so the person is drawn by that light.

One person per card, upper body only, in a different pose each time. Nothing answers the cursor. The creatures that were here first (an octopus, a butterfly and a spider) were too indirect and are archived (`archive/creatures/README.md`).

| Card | Scene | Loop | Key beat (the still, the reduced-motion frame, where Stop motion settles) |
| --- | --- | --- | --- |
| **Labs** | "Night shift": seated, three-quarters from behind, wiring a development board beside a laptop | 11 s | 4.6 s: the board running, the terminal alive, the screen and the person at their brightest |
| **Studio** | "The conductor": standing in profile, drawing code out of the air, condensing it into a component and sending it into a page | 10 s (12 s authored, played through a time warp) | 4.9 s: the component formed in the hand, its coral light on the face |
| **Robotics** | "Inspection light" (**Concept**): standing three-quarter front with a tablet, directing a finishing robot along an interior wall | 11 s | 4.4 s: mid-pass, the lamp raking the rough plaster, the tablet's passes filling |

What a visitor should take from a key beat in two seconds: Labs, "someone building and testing hardware"; Studio, "someone building an interface from code"; Robotics, "a robot finishing a wall, directed by a person". The cold test (section 14) checks this.

## 2. Where the works live

- **The band:** each card's foot (`[data-works-band]`), bled to the card's left, right and bottom edges, 8 px under the subdomain row, **240 px tall at every width**. Nothing is drawn above its top edge, so nothing can cover the card's text. Test: the band's top is at least 8 px below the subdomain row at 1440, 1280, 1024, 768, 390 and 360 px and at 200% text size (`scripts/review/bandtop.mjs`).
- **Frame and crop: fit height, crop width.** Scene space is 240 units tall with x = 0 at the band's centre. The band's width is always its live `clientWidth`, so a wider card shows more of each side and never a bigger scene. This replaces v6's fixed composition frames (360/288/312), and fixes v6's resize bug (scenes became close-ups after a window resize).
- **Canvases:** two per card, created on the client: the engraving (WebGL2) and the crisp overlay (2D). Device pixel ratio capped at 2.
- **The still:** a `<picture>` in the band, server-rendered: the key beat, cropped from the centre by CSS (`object-fit: cover; object-position: center`), the same rule as the live crop (section 9).
- **Robotics' Concept tag:** real text in the band, top-left, 12 px in from each edge: Geist Mono label style (0.75rem, uppercase, tracking 0.06em), "CONCEPT", Quiet Ink (`--ink-quiet`, 5.7:1 on Shell Black; the top-left of the Robotics band is the dark far end of the wall). `aria-hidden`: the card's accessible name carries it, now "Enter Robotics, construction robotics for interior finishing (concept), robotics.mourad.com".
- **The card stays one link.** The band, its canvases, its still and the tag are `aria-hidden`, take no pointer events and have no tab stop.

## 3. Art direction: the work is the only light

- **Lighting.** Each scene is a dark room. The only light is the work: the laptop screen (Labs), the component in the air (Studio, in coral, travelling with it), the robot's lamp and the tablet (Robotics). The person is drawn by that light:
  - **Lit side:** the side facing the work catches a crisp rim of light (`litForm`: a falloff from a point light, then the same shape pushed away from the light in a darker falloff, so a rim stays on the facing edge).
  - **Shadow side:** the far side falls into darkness.
  - **Details:** a darker hair cap, a minimal face or cheek profile toward the light, and a thin ground-coloured outline that separates the figure from what is behind it.
- **The figure,** built in head units:
  - Shoulders about 2.5–2.7 head-widths across; the torso narrows to the waist; the arms hang **outside** the torso, elbows at the waist, with real upper-arm and forearm lengths (two-bone IK).
  - Upper body only: no hips and no knees.
  - **Rejected by the founder:** a huge back, tiny arms, a stomach wider than the chest, a figure sitting away from his own desk, and a fake "rotated" laptop.
- **Props are real objects in millimetres** seen through one pinhole camera (`camera.ts`), so every edge in a scene shares one perspective. Solids get crisp line-work edges drawn over the engraving.
- **Accent, on purpose only:** the LED, the progress bar and keyword marks (Labs); the code's keywords, the component and the slot's flash (Studio); the robot's stripe and lamp, the tablet's passes (Robotics).

## 4. The scenes

Each scene is a pure function of loop time: every frame is computed from t alone. That makes the loops seamless, lets them run at offset phases, and lets Stop motion and reduced motion jump to the key beat.

### Labs: "Night shift" (11 s)

- **Bench:** a development board on standoffs right in front of him, partly hidden by his body: a big finned heatsink, a 40-pin header, USB, Ethernet and power ports toward the laptop, chips, traces and a status LED. A USB cable runs to the laptop.
- **Laptop:** beside the board on the same line, turned toward his face, lid and base in true perspective. The screen is drawn in its own 120 × 80 space and mapped onto the lid in 44 strips.
- **Both hands work:** the far hand seats a jumper wire on the header (0.9–1.85 s, pulled at 9.5 s), the near hand steadies the board.

| t (s) | What happens |
| --- | --- |
| 0–1.85 | The far hand carries the wire to the header and pushes it home |
| 1.9 | The LED goes blue |
| 2.3–7.2 | The terminal runs: lines scroll, 0s and 1s fall, the progress bar fills. The screen brightens (light 0.75 → 1.0) and so does he. He looks toward the screen (2.5–3.2) |
| 7.2–9.5 | Done: the bar full, the light at 0.9 |
| 9.5–10.7 | He pulls the wire; the LED goes out; the terminal clears and the screen returns to idle |

### Studio: "The conductor" (10 s, authored on 12 s)

- **The page** is a glass panel in the dark, right of centre: a top bar, rows of three cards, and one empty dashed slot.
- **Code** draws out of the air beside his hand (1.45–2.8 s), line by line, keywords in coral; it condenses into a component card (3.5–4.5 s); the card flies on an arc into the slot (5.1–6.25 s); the slot's outline flashes coral (6.35–7.6 s); the rows scroll on (9.4–10.8 s authored).
- **The light** travels with the work and lights his face and chest; a slow breath lifts him 0.9 units on a 5 s cycle.
- **The time warp** plays the 12 s choreography in 10 s by cutting the idle stretch: `[0, 0.6] [7, 7.6] [8.4, 10.8] [10, 12.6]` (loop time, authored time).

### Robotics: "Inspection light" (11 s, Concept)

- **The wall** recedes from the left into the dark, in 1200 mm panels of 40 mm plaster cells. The worked panel goes from rough to smooth in eight passes (1.3–7.7 s), the trowel plate square to the wall.
- **The lamp rakes the wall,** as plasterers check a finish: the rough plaster glitters near it (a sixth-power noise term), and each finished pass turns into calm, continuous lines.
- **The robot:** a wheeled base with a yellow stripe, a mast, a two-link IK arm (820 and 800 mm), a trowel plate and a yellow lamp bar.
- **The person** stands in the foreground with a tablet whose screen shows the eight passes filling in yellow; its glow lights him from below. He taps to start (0.75–1.15 s), looks up as the arm folds (7.6–8.3 s), taps again (8.35–8.75 s), and walks alongside as the robot drives one panel along (8.75–10.45 s).
- **The loop:** the camera tracks with them, so the loop meets itself one panel along, with no visible seam; the wheels turn exactly 1.5 times (a spoke is a full diameter, so half turns match).

## 5. The renderer

- **Three engraved passes** in Canvas 2D: **colour** (tone as grey, the accent as red-shifted grey), **coverage** and **line weight**. A pack shader turns them into `@mourad/render`'s mask (r tone, g weight, b accent share, a coverage), and the real `LinesPass` engraves it: variant "ground", weight mode, `maxWidth` 0.25, bloom 0.18 from mip level 3.
- **A fourth, crisp pass** draws hairlines, dashed outlines and the 0/1 glyphs onto the overlay canvas, so they stay sharp. A form in front "occludes": it cuts the crisp line-work beneath it.
- **Tokens at runtime, never copies:** `--paper` (ink), `--bg-1` (ground), the arm's accent (`--labs`, `--studio`, `--robotics`), `--bar-period` (4 px, 3.5 px at 2×, 3 px below 480 px wide; in device px, rounded, never fewer than 2), `--mono` for the glyphs (Geist Mono, through `next/font`; the first draw waits for `document.fonts.ready`).
- **Line phase:** measured from the canvas centre on a whole CSS px, so the centre-cropped still and the live canvas put every line in the same place at any width. (The prototype measured from the left edge; parity runs the build that way.)

## 6. The entrance

The first time a card is at least 20% in view, the light falls into the band before the loop starts. It never replays.

- **Columns:** light falls only at that card's letter-stem columns: `WORDMARK_STEMS` placed by the wordmark's live box, exactly as the card's tail does. Each column runs between its gradient's half-feather points. Stacked cards (below 1024 px) span the whole name and get all its columns.
- **Timing:**

  | s | What happens |
  | --- | --- |
  | 0–0.6 | The columns drop from the band's top on `--ease-out`: a trail at tone 0.28, the head brightest (0.78) over its last 36 units |
  | 0.4–1.4 | The scene's opening frame (its phase time, not the key beat) is revealed sideways from the columns, on `--ease-out`, until the whole band shows |
  | 1.2–1.8 | The columns fade out |
  | 1.8 | The loop runs from its phase |

- **Mechanism:** a mask around the composited scene, drawn by the band itself (`Band2D.paint`): the columns are drawn first, then the scene is clipped to the union of the columns widened by the reveal radius, so free light never lies over a part that is in.
- **First paint:** an inline script before first paint sets `data-works="build"` on the card list when the works can play (script, WebGL2, no reduced motion, no stored Stop). That hides the stills, so the band starts as the card's bare surface and the light falls into it. In every other case the still shows. A card that fails (section 8) gets `data-works-failed`, and its still shows again.
- **Stopped at load, or stopped mid-entrance:** no entrance; the key beat is drawn at once.
- **Reduced motion:** no entrance; the works are not loaded at all (the still is the frame).

## 7. Running rules

- **Plays** while its band is at least 20% in view. Pauses off screen and in a hidden tab, and resumes where it was: scene time advances only while it plays.
- **Frame rate:** unhovered cards draw at 30 fps, the hovered card (pointer on its list item) at 60. Time runs at the real rate either way.
- **Phases:** Labs 0, Studio 3.3 s, Robotics 6.6 s, so no two key beats land together.
- **Stop motion:** each card joins `@mourad/render/motion` (`joinMotion`); `stopping()` is true while it settles. Settling takes the shortest way round the loop to the key beat over 0.8 s on `--ease-out`, then draws nothing. A card not in view when Stop is pressed jumps to its key beat. Play continues from the key beat.
- **Reduced motion:** the works chunk is not loaded; the still shows. If reduced motion is turned on while the works run, each card draws its key beat once and again on resize.
- **Seams:** every loop meets itself with no visible jump. A test renders the last frame and the first of each loop and allows a small pixel difference (`scripts/works/seams.mjs`).
- **One loop for all three:** one `requestAnimationFrame` loop, requested only while some card is entering, playing or settling in view. At rest, off screen or in a hidden tab it requests none.

## 8. Loading and failure

- **When:** `HeroIslands` mounts `WorksMount` (its own chunk, `next/dynamic`, `ssr: false`) after the entrance ends (`EARLIEST_LIVE_MS`, 1200 ms) and the page is idle, **on every device, touch included**, unless reduced motion is on.
- **No WebGL2,** a failed program or a lost context: that card keeps (or gets back) its still. There is no error state.
- **The budget gate:** if a card's median main-thread time per frame is over 4 ms for 2 s straight, it falls back to its still and stops, without telling the visitor.

## 9. Stills

- **What:** the key beat of each scene, rendered by the real scenes in headless Chrome (`scripts/works/stills.mjs`, through the harness `scripts/works/harness.mjs`), never by hand. Committed to `apps/mourad/public/works/`.
- **Sizes:** 960 × 240, the widest band (stacked cards at 1023 px), so every narrower band is a centre crop. Three files per card, each AVIF and WebP: 1× (period 4 px), 2× (period 3.5 px, 1920 × 480), and 2× for screens narrower than 480 px (period 3 px). `<picture>` picks by media and density.
- **Role:** the first paint when the works cannot play; the reduced-motion frame; the no-WebGL frame; the fallback after a failure. `loading="lazy"`, `decoding="async"`, width and height set, so the band's 240 px is reserved and CLS stays 0.

## 10. Accessibility

- The works decorate a link whose name already says everything, so they are `aria-hidden`, unfocusable and take no pointer events. The Concept tag is visual; the Robotics card's accessible name says "(concept)".
- Reduced motion: the still; no WebGL is loaded. Stop motion settles every card (section 7).
- Forced colours: the band hides; the text stays.

## 11. Budgets and measurements

| | Budget | Measured (29 Nov 2026; Intel Arc 140T through ANGLE, Chrome; `scripts/works/perf.mjs`, `scripts/review/works.mjs`) |
| --- | --- | --- |
| Main thread per card per frame, no throttle | (≤ 1 ms implied) | p50 Labs 1.0–1.5 ms, Studio 0.2 ms, Robotics 1.2–1.4 ms (342 and 405 px, 1× and 2×). The prototype: Robotics 107–174 ms, Labs 3–7 ms |
| Main thread per card per frame, 4× CPU throttle, 390 px | ≤ 4 ms | **Not met.** p50 Labs 6–14 ms, Studio 4.1–4.7 ms, Robotics 6–15 ms. In the app all three cards fall back to their stills under 4× throttle (the gate below working as designed) |
| Draws in 2 s, bands off screen / tab hidden | 0 | 0 / 0 |
| Frame rate | 30 unhovered, 60 hovered | 29.3 / 59 |
| Works chunk, gzipped | ≤ 40 KB, after first paint | 19.5 KB (49.6 KB raw), requested after the entrance and idle |
| JS before WebGL (the page) | < 200 KB | `scripts/review/jsbudget.mjs` |

**Why the throttled budget is missed, and what would meet it.** Under DevTools' 4× throttle even Studio, whose scene code costs 0.2 ms unthrottled, reads 4–5 ms: the fixed cost of a frame (two Canvas 2D passes flushed into WebGL textures, the pack and lines passes, the mipmap) is synchronous work the throttle multiplies. Moving the 2D passes to a software canvas, or uploading through `ImageBitmap`, was tried and measured: the first is slower (the figures' raster moves to the CPU), the second differs across browsers in how it flips and premultiplies. Meeting 4 ms at 4× means drawing the scenes as WebGL geometry instead of Canvas 2D, a rewrite of every scene against the approved look; it is a decision for the founder, not a default. Until then the budget gate keeps slow devices on the stills, without telling the visitor. A real mid-range phone has not been measured yet (no device here); that measurement decides whether the rewrite is needed.

**Parity with the prototype** (`scripts/works/parity.mjs`, 108 frames: three arms × three widths × twelve times): Studio matches to the pixel (within 2/255). Labs differs on at most 0.09% of pixels (its screen is mapped in 11 strips, within 0.16 px of the prototype's 44). Robotics differs on at most 0.53%: its plaster wall is drawn in the pack shader with 4 × 4 samples a pixel where the prototype filled each cell, so glint edges shift slightly. Invisible at 1×; the gate fails above 0.6%. Seams: `scripts/works/seams.mjs` (each loop's last frame to its first changes no more than an ordinary frame step; all three pass).

**What made it cheap** (all measured by the parity check): Robotics' wall became a backdrop in the pack shader (one texel per cell, the camera's exact homography, a separable lamp falloff) instead of 13,000 fills a frame; coverage rides in the colour pass's alpha, and the weight pass, which no v7 scene varies, is drawn once per size, so one 2D pass is uploaded a frame instead of three; textures are allocated per size and refilled with `texSubImage2D`; runs of unchanging draws are baked into cached layers (Labs' desk, laptop body and board; Studio's panel frame and rows); Labs' screen is mapped in 11 strips; the hovered card is capped at 60 fps on high-refresh displays.

## 12. Reviews

The review gates' findings on the motion, and what was done about each, are recorded in `docs/design/mourad-com/review-log.md`.

## 13. Replaced

v7 replaces everything below that conflicts with it.

- **v6 (prompt 12, 27 Nov):** figures cut at the waist; Labs recomposed around a large laptop, Robotics around a calm wall and a robot of clean planes; fixed composition frames (360/288/312). Replaced because the stencil figures still read as cut-outs, and the fixed frames cropped badly after a resize. Code `scripts/mockups/the-works/v6/`.
- **v5 (prompt 11):** a flat stencil silhouette filled with half-period lines, as a signed distance field. Replaced because a flat silhouette carries no light; v7 draws the person by the work's light.
- **v4 (prompt 10):** a figure of dissolving vertical bars. Failed: at card size no one could make out a person; a person is read by their outline.
- **v3 (prompt 09):** a soft, shaded 3D silhouette with a head and feet. Too literal, and one pose copied three times.
- **v2 (prompt 08):** the person answered the cursor. Dropped: the founder wants scripted scenes; nothing in the band answers the cursor.
- **v1 (prompt 07):** three different cursors per card. Dropped with v2.
- **The creatures** (05–08): an octopus, a butterfly and a spider. Too indirect for the 10-second test (`archive/creatures/README.md`).
- **From the plans:** "builds once, then holds still; answers the pointer on hover" (`01-mourad.com.md`) is replaced by the looping, cursor-free scenes above.

## 14. The 10-second cold test

The kit is `09-the-works-cold-test.md` with the one-page sheet `the-works-cold-test-sheet.html`. The v7 stimulus is `screens/the-works-v7-key-1440.png` (the key beats) or the clip `screens/the-works-v7-all-1440.mp4`. It asks "What does each part of the company do?" and "What is the person doing in each card?".

## 15. Captures

All in `docs/design/mourad-com/screens/`, made from the build (`node scripts/works/captures.mjs` against the production server):

- Key beats in the page: `the-works-v7-key-1440.png`, `the-works-v7-key-390.png`.
- One loop of each card at 400 px, 60 fps: `the-works-v7-loop-{labs,studio,robotics}.mp4`.
- All three playing together at 1440: `the-works-v7-all-1440.mp4`.
- Timing and the off-screen check: `the-works-v7-perf.json`.
