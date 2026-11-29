# mourad.com — the creature worlds in the arm cards

Status: **built, reviewed, and revised after the founder's review** (prompt 05, 23 Nov 2026). The WCAG 2.2.2 exception of the first build is resolved by Stop motion. This file supersedes sections 1, 2, 3, 4 and 6 of `05-creatures-in-cards.md` where it says so; the rest of `05` stands (see [What 05 still holds](#what-05-still-holds)).

**Skills that informed this file:** `frontend-design` (one idea: the card *is* the world's plate, with the type printed over it), `impeccable` `shape` in pinned mode (seed: none (pinned); the direction contract's thesis is unchanged), `emil-design-eng` and `animate` (what runs, at what rate, what eases and what is instant), `choreograph` (the grid ripple still leads; letters are a wink, never a second show).

## Brief

- **The world prototypes are the spec.** `experiments/creatures/worlds/{butterfly,spider,octopus}/index.html`, approved 22 Nov 2026. Look, behavior and timing are ported, not reinterpreted. Every visible change has a reason that comes from the card and is listed in [Changed from the prototypes](#changed-from-the-prototypes).
- **Three founder decisions** (prompt 04): the creatures roam while their card is on screen; no side of a card ever shows empty card around the world; the creatures may touch the text, minimally.
- **The type is printed over the plate.** Like letterpress over an engraving, the card's text sits on top of the world and is never hidden. The creature passes *under* the letters; letters answer it.

## 1. The world fills the card

This replaces 05 section 1 ("The slot" and "No pasted rectangle").

### Layers (inside the card, which is `isolation: isolate`)

| z | Layer | Pointer |
| --- | --- | --- |
| −2 | **The world**: `.world`, `position: absolute; inset: 0`, the still and then the live canvases. `aria-hidden`, nothing focusable | `pointer-events: none` |
| −1 | The card's falling light (`.card::before`, unchanged) and the card's top hairline (moved from the card's `box-shadow` to `.card::after`, which the world would otherwise cover) | none | *(Superseded: see [Changed after founder review](#changed-after-founder-review-prompt-05).)*
| 0 | The text: name, line, subdomain row | the link, as today |

- The world never draws in front of the text, so the text stays legible, stays selectable as before and stays a real link. Every pointer event lands on the `<a>`; the world reads the pointer from the card, as 05 did.
- **The band.** The bottom 240 px of the card is the creature's band: the `data-creature-slot` element stays in flow at 240 px with the same margins as in 05 (`margin: 8px calc(-1 * pad) calc(-1 * pad)`), so the card's height, the subgrid rows, the peek and the first screen are exactly as in 05. It no longer draws anything itself; it is the frame the camera is set in.
- **Framing from the band's height only.** Each creature's scale is its prototype's compact height term at the band's 240 px: butterfly `S = 240 / 2.2 = 109.1 px`, spider `S = 240 / 1.78 = 134.8 px`, octopus `S = 240 / 1.2 = 200 px`. Card widths (272 px at a 320 px screen up to 959 px at 1023 px) show more or less of the world at the sides, never a different creature.
- **The camera continues above the band.** The canvas is the whole card. Its projection is the band's projection with clip-space y remapped so the band sits at the canvas foot (an off-axis frustum: `y' = (240/H)·y + (240/H − 1)·w`). Above the band the same world carries on up behind the text: the forest's trunks and canopy, the lab's wall and shelf, the deep water.
- **Line phase** is anchored to the card's horizontal centre (05).

### No empty space on any side

- **Overscan.** Every world's ground, plants, bench, seabed, rocks, wall and backdrop extend past the furthest the camera can see, with at least 25% margin, at all of these at once:
  - pointer parallax at its extremes: azimuth ±6°, elevation ±3° (all three prototypes);
  - camera follow at its clamps: *(Superseded: see [Changed after founder review](#changed-after-founder-review-prompt-05).)* butterfly `camX ∈ [−span, span]` (span from the 3.3-unit world), `camZ = 0.55 + 0.5·z` up to `FLY.z = 1.65`; octopus `camX ∈ [−1.05, 1.2]`, `camY ∈ [−0.1, 0.45]`; spider fixed centre;
  - every card width from 272 to 959 px, every card height from 380 to 520 px (large text), and the still (1024 × 512).
  The extents each world needed are recorded in [Overscan, as built](#overscan-as-built).
- **Far edges fade, never cut.** Where a world ends in depth it ends in its own atmosphere, reaching the card surface exactly: the deep sea in its fog (`fog [5.4, 9.8]` in the prototype, extended so the furthest seabed is fully fogged), the forest in shade under the canopy, the lab in the bench lamp's falloff into the dark. No hard world edge, no band where the engraving stops.
- **The 24 px side fades and the top fade of 05 are removed.** The world is opaque to the card's edges. A vignette is not added. *(Superseded: see [Changed after founder review](#changed-after-founder-review-prompt-05).)*
- **The darkest value of every world is the card surface** (`--bg-1`), so where the world is darkest it is the card.

### The world under the text

The world continues behind the text and darkens there by its own light, not by a pasted gradient:

| World | What darkens it above the band |
| --- | --- |
| Octopus | The dark water: away from the seabed the water's light falls off with height and distance into the fog |
| Butterfly | The canopy: above the clearing the trunks rise into the shade of the leaves |
| Spider | The bench lamp: its light falls off up the wall, past the shelf, into the dark |

**Limits under the text** (luminance Y of the world, 0–1, at its brightest under each text box plus 4 px):

| Text | Colour | Needs | World Y at most | Gives |
| --- | --- | --- | --- | --- |
| Name (56 px serif, large text) | `--ink` (Y 0.829) | 3:1 | 0.20 | ≥ 3.5:1 |
| Line (15 px) | `--ink-soft` (Y 0.479) | 4.5:1 | 0.050 | ≥ 5.3:1 |
| Subdomain row (13 px mono) | `--ink` | 4.5:1 | 0.09 | ≥ 6.3:1 |

The caps leave headroom for the card's own falling light (`.card::before`), which is drawn over the world: with the first caps (0.22 / 0.06 / 0.12) the light bars over the spider's lit arm brought the subdomain row to 4.45:1. Boxes are what the text draws (its glyph runs), not its full-width block.

- Each world's light model is tuned so these hold at every camera extreme. A **limiter** in the lines pass enforces them as a hard ceiling on world pixels under the text boxes (soft knee, so it never reads as a shape); it engages only where the light model alone would exceed the cap. The creature itself is exempt: it is not the world, and its time over the text is limited (section 3).
- Measured by the contrast check in `scripts/review/worlds-text.mjs` (gate 4).

### Tested automatically

`scripts/review/worlds-edges.mjs` drives each creature to every extreme above (parallax corners, follow clamps both ways, each card width at its breakpoint and the 1024 × 512 still), samples the composited canvas's outer 4 px on all four sides, and fails if any sample is bare (alpha < 0.98) or if the engraving's line density along an edge falls to zero (no line crossing in any 32 px run). It writes a sample sheet per creature (`worlds-edges-<creature>.png`).

## 2. Running: the creatures roam while on screen

This replaces 05 section 2.

| State | When | Rate |
| --- | --- | --- |
| **Still** | Before the creature mounts | The still (an image). No script |
| **Awake** | The card is hovered or keyboard-focused | Full rate (display refresh) |
| **Roaming** | The card is at least 20% in view and not awake (fine pointer); or at least 60% in view (touch) | 30 fps: a frame is drawn only when 31 ms or more have passed since the last. Every rate is per second, so the motion is the same, in fewer frames |
| **Paused** | Under 20% in view (touch: under 60%), off screen, or the tab is hidden | Nothing runs. It resumes exactly where it was (the step after a pause is clamped to 1/20 s, as in the prototypes) |
| **Asleep** (touch only) | 20 s without a scroll, touch or pointer event on the page | The creature is asked to settle (below); its loop stops when it has, or after 6 s. Any scroll or touch wakes it to Roaming |

- **More than one creature may roam.** At most one is awake: waking a card returns any other awake card to Roaming.
- **Settling** (touch sleep only): the butterfly holds its next perch, the spider finishes its task and stands, the octopus goes home to its jar (the prototype's `home` path). Then the loop stops and the last frame stays.
- **The swap.** The first live frame is the still's state, to the pixel (section 7). *(Superseded: see [Changed after founder review](#changed-after-founder-review-prompt-05).)* Roaming then **eases in**: the simulation's time scale rises from 0 to 1 over 1.0 s (smoothstep), so nothing jumps into motion. Resuming after a pause does not ease (it was already moving).

## 3. The creatures and the text

### What the world may do near text

- The world's ground stays in the band. **The creature and what it carries** (a shell, an LED, the laser dot's light, the lantern's glow) may cross the text area. Rocks, bench, plants and the robot arm are the world: they stay as the prototype placed them.
- **Outside a sanctioned visit** each creature keeps its body below the subdomain row: *(Superseded: see [Changed after founder review](#changed-after-founder-review-prompt-05).)* its target choices are clamped to the band, and its camera follow is unchanged. The subdomain row is measured as what it draws (dot, text, arrow), not its full-width block.

### Letters

- The **name** is split into per-letter spans (`<span aria-hidden="true" data-letter>`), with the real name kept in the DOM as screen-reader text, so the link's accessible name is unchanged ("Enter Labs, Open-source work…, labs.mourad.com"). The line and the subdomain row are not split.
- A letter can be **nudged** (translate and rotate) or **lit**. Lit: it brightens from `--ink` to `--paper` and a soft glow of the arm's accent rises behind it (`text-shadow: 0 0 12px accent / ≤ 0.45`); the letter itself never takes the accent (DESIGN: no accent as a text color). Nudges spring back: a critically-damped spring, `ω = 14 rad/s, ζ = 0.9`, which returns within 600 ms. Lighting fades in and out at `1 − e^(−10t)` (about 0.3 s).

### What each creature does with the text (one wink each)

| Creature | When | What | Letters |
| --- | --- | --- | --- |
| Butterfly | Hover: the sun passes over "Studio" | **The letters warm in the sun**, as its flowers open in the light: each letter within 0.4 S of the sun lights with its distance and the sun's strength | Lit. No movement |
| Spider | Hover: the laser held on a letter of "Robotics" for 0.6 s | From the bench, the turret turns up and **scans the letter**: the prototype's beam and corner brackets, sized to the glyph. Scan lasts 1.6 s | The scanned letter is lit while it is scanned |
| Octopus | Hover: the lantern passes over "Labs" | **The lantern lights the letters it passes**, as it lights the seabed: each letter within 0.42 S of the lamp brightens with its distance (the prototype's lamp falloff) | Lit. No movement |

The spider's beam, the sun and the lantern are light, not body: they do not count as covering.

**Built differently from this spec's first draft:** the butterfly was to perch on the top of a letter. At the card's scale it cannot: folded side-on it stands about 105 px tall, the name's glyph tops are 33 px below the card's top edge, so it would be cut by the card's edge, and the flight to the letter covered 54% of the name (the limit is 15%). It answers the name with light instead, like the octopus. All three winks are now light and need no body over the text.

### Hard limits (enforced in code, measured by the text script)

| Limit | Value |
| --- | --- |
| Creature cover of the name's glyph area, any frame | ≤ 15% |
| Creature cover of the subdomain row | 0 (never) |
| Continuous time with the creature over any text | ≤ 2.0 s |
| A rest on a letter | ≤ 4.0 s, then it leaves (the governor supports it; no creature rests on a letter as built) |
| Text interactions per card | at most one every 20 s (from the end of the last) |
| Letter displacement | ≤ 3 px translation, ≤ 4° rotation, back within 600 ms |
| Reduced motion | No letter moves or lights, and no creature crosses the text |

**How they are enforced.** The engine's text governor measures the creature's footprint each frame (circles the creature reports for its body and wings, in canvas px) against the text boxes and the name's per-letter boxes. It grants a visit (at most one per 20 s), counts cover and time, and tells the creature to leave (`mustLeave`) the moment a limit would be passed. Outside a visit, it gives the creature a ceiling (the band's top) that its targets are clamped below. If the creature still covers the subdomain row, it is sent away at once. Letter springs clamp their offsets to the limits.

**How they are measured.** `scripts/review/worlds-text.mjs` runs each creature for 3 minutes of roaming plus the scripted hover play and logs: the share of frames with any text covered, the longest continuous cover, the largest title cover, any subdomain-row cover, and the largest letter displacement.

## 4. Input in the card

This replaces 05 section 3's table, focus points and touch rules. The wake timeline with the grid (05 section 3) stands: ripple at 0 ms, the creature receives its input at 140 ms, leaving within 140 ms never wakes it; keyboard focus has no hold.

| Creature | The pointer is | In the card (hover) | Stage only (taps) |
| --- | --- | --- | --- |
| Butterfly | The sun and a fingertip | Flowers open in the light and it basks; move slowly near it in flight and it follows; hold still and it lands on your fingertip (a ring fills first); hold over a flower 0.6 s and it flies there; a fast swipe and it claps and flees | Tap it: eyespot warning. Tap the ground: a flower grows |
| Spider | A laser pointer | Sweep the dot: it chases, then pounces; point and hold: it walks over, scans and names it; circle it: it dances; a fast swipe: emergency stop, it folds, then reboots | Tap the bench: drop an LED |
| Octopus | A lantern | The light reveals the scene and plankton glow where it is swept; linger and it comes to look; hold still and an arm touches the light (a ring fills first); light the tube worms and they snap shut, the crab and it raises its claws; a fast swipe and it inks and hides in the nearest cover, camouflaged | Tap the sand: drop a shell. Tap it: display |

- **The card is one link.** In card mode there is no `pointerdown` handler at all (the octopus prototype's compact `pointerdown` and its `preventDefault` are removed), no tap action. Every click and tap navigates.
- **Pointer over the text.** The pointer is read over the whole card. Over the text it is still the sun, the laser or the lantern: the butterfly's finger plane and the octopus's lamp plane are unprojected from the band's camera as in the prototype; the spider's laser has no bench under the text, so it rests on the letter it points at (section 3).

### Keyboard focus

Focus wakes the creature as if the pointer rested at one point, fixed when focus arrives, for **5 s**; blur ends it. Then it goes back to **roaming**, not to a rest.

| Creature | Focus point | What you see |
| --- | --- | --- |
| Butterfly | A fingertip at (+0.6 S, −0.45 S) from its body | Held still: the ring fills over 1.2 s and it lands on the fingertip |
| Spider | The laser on whichever machine (DC motor, breadboard, hand-off pad, dock) is nearest the spider | It walks over, scans the machine and names it |
| Octopus | The lantern at (+0.35 S, −0.25 S) from its head | It comes to look; the ring fills over 0.6 s and an arm reaches out and touches the light |

- Leaving a still-focused card with the pointer returns to the focus point with a fresh 5 s window (05, changed in review).

### Touch (`hover: none`)

- While it roams, the card has no input: a tap is a navigation.
- **The touch showing of 05 is dropped.** The creature is already alive while you look; a light or fingertip appearing where no finger is would read as a glitch.

## 5. Reduced motion

| | Card (`prefers-reduced-motion: reduce`) |
| --- | --- |
| Rest pose | The still's state. No roaming, flying, swimming, jetting or walking; the prototypes' reduced cuts (butterfly between perches, spider between tasks) do **not** run in a card: in a card a cut every few seconds is a change nobody asked for, and the still already shows the world |
| Hover or focus | One frame: the awake pose. *(Superseded: see [Changed after founder review](#changed-after-founder-review-prompt-05).)* The world lit by the pointer at the focus point (sun, laser dot, lantern), the creature turned toward it, as each prototype's reduced path draws it. Pointer moves do not redraw |
| Leave or blur | One frame: the rest pose again |
| Text | No letter moves or lights; no creature crosses the text |
| Touch | The still stays; nothing mounts |

Each change is one drawn frame; between changes no loop runs. Stage mode keeps each prototype's reduced path unchanged.

## 6. Accessibility

05's rules stand: the world is `aria-hidden` with nothing focusable, the still's `alt` is empty, the link's accessible name is unchanged (checked in the accessibility tree), focus is visible on all three cards.

**Flashes**: nothing flashes more than three times a second. Checked frame by frame: the octopus's ink (a dark cloud) and camouflage (a colour change over ≥ 0.4 s), the spider's LED row and its celebration, the butterfly's clap. Any blink faster than 3 Hz in a card is slowed to 3 Hz and listed below.

Measured by `scripts/review/worlds-flash.mjs` on every motion and parity video (true speed, 60 fps): in every window of a quarter of the 341 × 256 px ten-degree area, pairs of opposing changes of ≥ 0.1 relative luminance with the darker under 0.8. All three cards and all 15 interaction videos: at most 3 in any second (most 0–2). A stricter test (changes of 10% of the window's own brightness) flags the butterfly's wing beats (up to 9 a second); their absolute change stays under 0.1, so they are motion, not flashes.

## 7. Loading and mounting

This replaces 05 section 4.

| Step | When | What |
| --- | --- | --- |
| First paint | HTML | `.world` holds the still: `<picture>` with AVIF and WebP at 1× and 2×, **1024 × 512** CSS px, anchored to the card's bottom centre (`bottom: 0; left: 50%`), cropped by the card. The band is the still's bottom 240 px. The first card's still is eager with `fetchpriority="high"`; the others lazy and low |
| Island | After the scripted entrance and idle, with `GridBorders` (unchanged) | `CreatureSlots`: observers and listeners, no creature code |
| First mount | The first `requestIdleCallback` (timeout 2 s) after the island; on touch, after the visitor first scrolls or touches the page | The first card in view is mounted: its engine and creature chunks are imported and built. On touch a card only roams at 60% in view, which a phone's first screen does not give it, so mounting earlier would only cost the load |
| Other mounts | A card comes within 200 px of the viewport | Same |
| Shaders | During mount | Compiled and linked in parallel (`KHR_parallel_shader_compile`) with no synchronous status query; the host checks them in 16 ms slices before priming. A synchronous link cost 460 ms of main thread on this laptop |
| Prime | During mount | The simulation runs from its seed for the still's warm-up (below) in 1/60 s steps, sliced into 6 ms tasks, without drawing; the fonts are awaited; one frame is drawn and swapped for the still in the same frame |
| Failure | No WebGL2, a shader fails, a lost context | The canvases are removed; the still stays |

- **Never during the first paint or the scripted entrance**: the island itself waits for both, and mounting waits for an idle callback after that.
- **Seeded state.** Every simulation is seeded *(Superseded: see [Changed after founder review](#changed-after-founder-review-prompt-05).)* (`prng(53)` as in the prototypes) and stepped at fixed 1/60 s while priming, so the state after the warm-up is the same in the stills script and in every browser. Warm-ups (chosen for a good still: the creature in the band, clear of the text): butterfly **4 s**, spider **6 s**, octopus **8 s**. Measured priming cost is recorded under Budgets.
- **Stills** *(superseded: the still is now the centre pose, `creature.centre()`, see Changed after founder review)* are written by `scripts/creature-stills.mjs` from the live creature at that state, at 1024 × 512 and DPR 1 and 2, as AVIF and WebP. Never drawn by hand.
- Cards taller than 512 px (very large text sizes) show the card surface above the still until the live canvas covers the card; the world's darkest value is the card surface, so the seam is not visible.

## 8. The package

Replaces 05 section 5 where it differs.

- `src/engine/`: as 05, plus the band projection (`bandToCanvas`), the text governor and letter springs (`text.ts`), and the run policy (Awake / Roaming / Paused / Asleep, rates, ease-in).
- `src/butterfly/`, `src/spider/`, `src/octopus/`: ports of the world prototypes: simulation, world, renderer and 2D drawing. The renderers stay separate on purpose (octopus: shadow map, fog, lantern, opaque jar, squeeze in the vertex shader; butterfly: grass in the vertex shader, procedural branch and leaves; spider: workbench solids, arm capsule clearance). Shared code is only what is identical (math, Spring, GL helpers, the lines pass).
- **API.** `mountCreature(world, arm, { mode, host, band })` returns:
  - `wake(origin?)`: Awake; the real pointer over `host` drives it, or a fixed point (`origin`, canvas CSS px).
  - `wakeAtFocus()`: Awake at the creature's focus point.
  - `rest()`: the input has gone; back to Roaming.
    - `destroy()`, `ready`, `awake`.
  The engine itself watches visibility (20% / 60%), the tab, reduced motion and, on touch, page gestures for the 20 s sleep.
- **Frame-rate independent**: every timer and per-frame blend in the world prototypes is converted to per-second rates (`1 − (1 − f)^(60·dt)`), equal at 60 Hz.
- **Colours from the tokens**: each ramp's accent stop is `--labs`, `--studio` or `--robotics`; the ground is `--bg-1`.
- **Test hooks** (dev and test only, not in the production behaviour): `?fixed`, `?ts=`, `?warm=` for all three; the octopus's `?lamp=x,y`, `?threat=s`, `?home=s`. `window.__creatures[key]` exposes `stats()`, `snapshot()`, `probe()` (screen positions for the capture scenarios), `force()` (camera extremes for the edge script) and `textLog()` (the governor's counters).
- **Parity harness**: `packages/creatures/dev/` shows each world prototype beside the port; `?set=1` opens the first prototypes for history.

## 9. Budgets

Production build, Intel Arc 140T laptop (as 05). A real mid-range Android phone: reported if one can be reached.

| | Budget | Measured |
| --- | --- | --- |
| JS before WebGL (first load) | < 200 KB, no creature code | 175.6 KB transferred before the hero's WebGL chunk (05: 174.5 KB); no creature code in it |
| Each creature chunk, gzipped | reported; flag > 30 KB | octopus 29.5 KB (closest to the flag), spider 24.2 KB, butterfly 23.0 KB; engine 9.7 KB + 4.2 KB shared; entry + island 2.1 KB |
| Stills (AVIF, 1× / 2×, 1024 × 512) | reported | Labs 7.7 / 20.2 KB, Studio 14.1 / 33.9 KB, Robotics 7.8 / 21.7 KB |
| Main thread, the hovered creature | < 2 ms per frame, p95 | Host's own measure (step + draw + GL submit), p95: octopus 1.2 ms, butterfly 1.3 ms, spider 1.1 ms |
| Main thread, all three in view (one hovered, two at 30 fps) | < 4 ms per frame, p95 | Every rAF callback in one display frame, summed (`scripts/review/worlds-perf.mjs`): p95 2.8 ms (Labs hovered), 2.5 ms (Studio), 2.5 ms (Robotics); single-frame maxima 3.0–4.8 ms. Nothing hovered: p95 2.8 ms |
| GPU frame time | reported | The WebGL timer query is not exposed in Chrome; as a proxy, display frame interval p50 16.7 ms, p95 16.8 ms in every scene above (steady 60 Hz with all three running) |
| Idle | nothing off screen or in a hidden tab; touch sleeps after 20 s | Off screen: all three paused, no creature frames. Hidden tab: 0 rAF in 2 s. Touch sleep: octopus settled home 5.5 s after the 20 s; spider 2.9 s |
| Lighthouse mobile, simulated | ≥ 90, TBT ≤ 50 ms, LCP and CLS no worse than 05 | 92 (3 runs); TBT 20 ms; LCP 3.3 s (05: 3.39 s); CLS 0; FCP 0.9 s |
| Lighthouse mobile, applied throttling | | 93–96; FCP 1.8 s (unchanged); LCP 2.3 s (05: 2.5 s); CLS 0; TBT 140–220 ms, all from the framework bundle and parsing, none from creature code |

Machine: Intel Arc 140T laptop (ANGLE D3D11), production build. **No real mid-range Android phone was reachable**; the phone numbers are Lighthouse's simulation only.

**First measurement failed and was fixed:** Lighthouse mobile scored 64 with TBT 2.2 s: shader programs were linked with a synchronous status query (460 ms of main thread on the laptop, more on a phone), and on touch the first card mounted during the load though it could not yet roam. Fixed as recorded in section 7 (parallel compile; touch mounts after the first gesture). No allowed cut (shadow resolution, tessellation, instancing, snow, DPR) was needed.

### Motion that starts on its own *(resolved: see Changed after founder review, Stop motion)*

WCAG 2.2.2 (Pause, Stop, Hide, Level A) asks for a way to pause motion that starts by itself, lasts more than 5 s and sits beside other content. Roaming while in view (founder decision 1) is such motion. What limits it now: reduced motion keeps the still; nothing runs off screen or in a hidden tab; touch sleeps after 20 s without a gesture. On desktop it runs while the card is in view. **Open, for the founder:** a small pause control in the hero (recommended), a desktop sleep after a few seconds without input, or accepting the exception.

**Cuts allowed** if a budget fails, each listed here when taken: shadow-map resolution or PCF taps on the ground; seabed and grass tessellation; instancing; fewer marine-snow particles; a lower DPR for creatures not hovered.

## What 05 still holds

- Section 3: the wake timeline with the grid (140 ms hold, ripple first), the focus window's 5 s and its WCAG 2.2.2 reasoning, "the card is one link".
- Section 3, Accessibility; section 5's engine pieces; the stills being generated, never drawn.
- The colour, font and line-phase rows of "Changed from the prototypes".

Superseded: section 1 (slot drawing, masks and fades), section 2 (zero CPU when nothing is hovered; settle-and-sleep), section 3's input table, focus points and touch showing, section 4 (still size, mount timing), section 6's budgets table (kept there as the baseline).

## Overscan, as built

Measured furthest visible point over every card size (272–1024 × 380–520 and the still) and every parallax corner, then built with margin.

| World | Seen at most | Built |
| --- | --- | --- |
| Octopus | the 1024 px card at the follow clamps sees |x| ≤ 6; the far edge is never nearer than 10.9 from the eye (fog is complete at 9.8) | seabed x ±8.5 (the prototype's 150 columns to ±5, then 20 coarser columns each side), y −3.2 … 5.5 |
| Spider | bench front |x| ≤ 3.85; wall |x| ≤ 5.31, z ≤ 3.17; floor under the bench |x| ≤ 4.40 | bench, wall and floor to |x| = 7, wall to z = 4.2; everything past |x| 1.7 fades in the lamp's falloff by 6.6 |

## Changed from the prototypes

All three: card scale from the band's height only, constant elevation, `bandProjection`, `prng(53)` per instance (the prototypes share one module-level stream between stage and card), colours and fonts from the tokens, the bg canvas filled with the card surface, the card readout at `READOUT_ALPHA` on the card's padding and only while awake (05), no presses in card mode.

### Spider

| Prototype | Port (card mode; stage unchanged unless noted) | Why (from the card) |
| --- | --- | --- |
| Bench top |x| ≤ 1.45; wall edges and top visible | Bench, wall and a floor under the bench to |x| = 7, wall to z = 4.2, fading in the lamp's falloff (along x 1.7 → 6.6) | No side shows empty card or a world edge |
| Wall: 2D dots only | Plus a faint engraved wall (tone 0.06, coverage 0.36) | Every edge needs line texture; lower coverage failed the edge test. The wall reads a shade greyer than the prototype's near-black |
| Wall side lines at the wall's ends | Panel seams at ±1.45 and ±4.35, full height, fading | No hard edge; the 405 px card keeps its look |
| Bench legs at ±1.45 | Also at ±4.35 | The longer bench |
| Solids lit evenly up the wall | Tone × (1 − 0.85·smoothstep(1.25, 2.8, z)) | The lamp's falloff darkens the world under the text |
| 2D wall layer | Under the text boxes, clamped to 60% of each cap (8 px soft edge) | 2D is not under the lines limiter; shelf and bin strokes reached Y 0.14 under the subdomain row |
| Laser with no bench under it: nothing | The dot is drawn at the pointer | The pointer may be over the text (section 3) |
| Wander look target with z undefined (the turret's pitch became NaN for good after the first wander) | `[x, y, 0]` | A prototype bug |
| Boot blink 5 Hz, reboot 4.3 Hz, QC 3.5 Hz | 3 Hz in a card | Flashes (section 6) |
| Stage reduced: dt of about 0.5 s per frame | 0.5 s fixed per frame | The engine clamps dt to 1/20 s; the reduced cuts would otherwise run 10× slow |
| A build in progress continues through a glyph scan | Paused, LED kept in the grip, resumed after | Carrying is the spider's usual state; otherwise the wink never fires |

### Octopus

| Prototype | Port (card mode; stage unchanged unless noted) | Why (from the card) |
| --- | --- | --- |
| Scale `min(w/2.2, h/1.2)`: 183 px in a 405 px card | `band.h / 1.2` = 200 px | Height term only (section 1): the creature is about 9% larger than in the prototype's 405 px card, the framing it had in its own wider card |
| Seabed x ±5 | x ±8.5, y −3.2 … 5.5 (the 405 px card unchanged) | Overscan |
| Water glow and shafts peak at the slot's top | Same peak at the band's top, fading out within 0.5–0.6 band heights above it | The dark water under the text |
| Jellies and snow at full strength everywhere | Fade with height (jellies z 0.6 → 1.6, snow z 1.0 → 1.7), then held under each text box's cap | The dark water; 2D is not under the lines limiter |
| Sand and rock tone even with height | × (1 − 0.85·smoothstep(0.55, 1.05, z)) | Light falls off with height; fogged far rocks under the text otherwise passed the caps |
| Lantern height clamped at 1.5 | 3.0 | So the lantern can reach the name and light its letters |
| Body and arms free to rise | Goals kept under the height where the dome meets the band's top + 6 px; arm points under the band's top at and behind the body; the touch arm only reaches a lamp below that | Section 3: a 3-minute roam covered the subdomain row for 12 frames before this; 0 after |
| `mustLeave` | Releases the touch arm, ends interest for 5 s, ends a cruise | Section 3 |
| Arms: 3 Verlet sub-steps per frame | `round(dt·180)` sub-steps, time-corrected | Frame-rate independence (30 fps roaming, the ease-in) |
| Jet sparks: a 50% chance per frame | 30 per second | Frame-rate independence |
| A degenerate jar case pushed a point about 1e5 × too far | Pushes it the intended distance | A prototype bug; it practically never triggers |
| Card `pointerdown` and its 26 ms (30 fps) timer | Removed | The card is one link; the engine runs the rate |
| Dark water above the far seabed: no engraving | A faint engraved water sheet behind the scene (tone 0.07 easing to 0.05 with height, coverage 0.35), always in the fog; far things fog into it opaquely (alpha 1 until fog 0.8) | No band where the engraving stops (section 1); partly transparent fog let the 2D glow push pixels past the caps. A soft horizon shows on wide cards where the far seabed meets the water |
| Snow, sand grains and sparks in front of the engraving | Fade to nothing under the text boxes (8 px soft edge) | They landed on world pixels already at the cap; at 1–2 px a fading dot does not read as a shape |

The water's own blue tints (glow, shafts, jellies, snow, sparks, lantern glow) stay as the prototype has them: they are the water, not the accent.

### Spider (frame rate)

Frame-rate: the stage labels' `lerp 0.14` per frame is `follow60(0.14, dt)`; everything else in the spider was already per second or per event.

## Parity (gate 2)

`scripts/review/worlds-parity.mjs`: the app's band beside the prototype's card at 405 × 240, same pointer, same scenarios, virtual 60 Hz time with `?fixed`. Sheets `worlds-parity-<creature>-sheet.png` (rows: rest, roaming at 2/5/8 s, each interaction ×3, reduced; prototype then app per column), side-by-side videos `worlds-parity-<creature>-<scenario>.webm`.

Same look, the same behaviours reached in the same states (butterfly FEEDING, EXPLORING, FOLLOWING, COMING TO YOU, LANDING, FLEEING; spider CHASING, POUNCING, SCANNING, DANCING, E-STOP, REBOOTING; octopus CURIOUS, TOUCHING, JETTING, HIDING, PEEKING), at the same speed. Differences kept, with their reasons:

- **Scale.** Framing from the band's height only: in a 405 px card the butterfly is about 19% larger than in the prototype's 405 px card (S 109.1 vs 91.6), the octopus about 9% (200 vs 183), the spider the same. One still serves every width.
- **The moment.** The app starts from the still's warm-up (4 / 6 / 8 s), so a scenario starts from a different moment of the creature's life than the prototype's; the creature's response to the same pointer is the same.
- **The card's light** (`.card::before`) falls over the band in the app; the prototype's card has none.
- **Readout.** Shown only while awake, on the card's padding (05).

## Changed after founder review (prompt 05)

The founder reviewed the built cards (`screens/founder-note-05-cards.png`, about 2040 px wide). Every change, with its reason:

### 1. The hero's light no longer covers the cards

- **Shipped option (a): the light is not drawn inside a card at all.** `.card::before` is now only the "light under a door" tail below each card's foot (28 px, fading out), masked by the name's stems as before. Inside the card the world is lit only by its own light.
  - Why not (b), the world receiving the stems as its own light: the worlds are already lit by a story-specific source each (canopy shafts, the bench lamp, downwelling water and the lantern), all engraved in vertical lines. A second set of vertical bars, even depth-correct, would read as the same veil the founder flagged, and it would add a pass and a texture to all three renderers and press against the text caps. (a) keeps the light where the founder wants it: on the wall, through the gaps and under each door.
- **No hover or focus brightening** of the card's light (the 0.22 → 0.4 rise is retired). The grid border is the hover frame.
- `.shafts` and `.stage` sit at z −1 under the cards in every layout; the cards are opaque. Checked in the gate 2 screenshots at 1920, 1440, 1024, 768, 390 and 360 px, at rest and hovered.

### 2. The creature never leaves its card

- **Rule:** no part of a creature (wings at full span, legs, antennae, arm tips, what it carries) is ever outside its card's rectangle; it may touch an edge at most.
- **The frame follows it** (`host.ts`): each frame the creature's footprint (every part, in canvas px) is checked against the card. While it is inside an inner safe area (inset `max(36 px, 14% of the width)` across, 36 px at the foot) nothing moves; past it, the frame eases along on a critically damped spring (ω 3.5 rad/s), never faster than the creature (plus 24 px/s to settle), frame-rate independent, snapping under reduced motion. A hard guard then keeps every part at or inside the edge. The frame is a lens shift of the band's projection (`bandProjection(…, pan, w)`): the picture slides under the card, the view does not change. Its reach is ±140 px across and ±48 px up and down; each world's overscan covers it (the edge test now includes those extremes).
- **The spider** had a fixed camera; it now has the same follow.
- **Where the frame cannot follow, the creature does not go** (card mode only): roaming targets, flight paths, flee and jet destinations, pounce landings and arm reach are clamped to where the whole body can be framed; it turns back like an animal at the edge of its territory. The per-creature values are listed below.
- **Tested** by `scripts/review/worlds-frame.mjs` at 272, 405, 607 and 959 px (numbers below).

### 3. Stop motion

- **One control for the page:** a real `<button>` above the cards' top right, before them in the DOM and tab order: "Stop motion" / "Stopping…" / "Play motion" (no `aria-pressed`), the hero's mono at 13 px in `--ink-soft`, a 6 px square (stop) or triangle (play) mark the size of the cards' dots, a 44 px hit area, a visible focus ring, the same on touch. Its row takes no height, so the cards and the peek do not move.
- **Stopping:** each creature finishes or abandons what it is doing and goes to the centre of its card by its own locomotion while its frame eases home (butterfly: flies to a perch at the centre and folds its wings side-on; spider: walks to the bench centre, faces you, legs settle, eyes dim, the arm finishes and parks, an LED is set down; octopus: leaves the jar or cover, crawls to the centre of the sand, the crab hides, the worms open, it perches with arms relaxed). At most 4 s (6 s if the octopus leaves its jar). Then the loop stops: no creature, world or ambient motion runs, and the last frame stays. Pressing again while it is stopping plays at once.
- **While stopped** nothing moves, hover and focus included; the grid border still answers the pointer. Nothing mounts while stopped: the still is the centre pose.
- **Playing** eases roaming back in from the centre pose (1.0 s).
- **Remembered** in `localStorage` (`mourad:motion` = `stopped` | `playing`), applied at hydration, before any creature mounts.
- **Reduced motion:** with no stored choice the page starts stopped; stopping is one cut to the centre pose; the control is shown so the visitor can choose motion.
- **The stills are the centre pose** (section 7 is superseded on this point): `creature.centre()` is deterministic, the still is drawn from it, and the live creature mounts in it, so the swap is pixel-exact whether the page is playing or stopped.

**WCAG 2.2.2 audit: motion on the hero that starts by itself**

| Motion | Starts by itself? | Lasts > 5 s? | How it stops |
| --- | --- | --- | --- |
| The three creatures and their worlds roaming | Yes | Yes | **Stop motion** (and off screen, a hidden tab, touch sleep after 20 s) |
| Entrance (the name igniting, the headline and cards rising) | Yes | No (under 1.5 s) | Ends by itself |
| The Cairo clock's pulse | Yes, once a minute | No (600 ms) | Ends by itself |
| The grid border's ripple and shimmer | No (pointer or focus) | Shimmer rests after a few seconds | User-started; stays |
| The touch grid's ripple when a card first comes into view | On scroll | No | Rests on its own |
| The name's light answering the pointer (the WebGL scene) | No (pointer) | — | Renders on demand only |
| The card's light, hover lift of the arrow | No | — | User-started |

### Per creature (frame, stop, centre pose)

| Creature | Kept framable (card only) | Stop: how it gets to the centre, and the pose | Measured stop |
| --- | --- | --- | --- |
| Butterfly | Flight targets, the fingertip, perches and flee destinations are pulled into a region where its whole span can be framed with the pan (reach 1.12 units sideways, 0.9 of that down, margin 12 px, an 80 px / 16 px reserve of the pan); the downstroke and nose-up pitch are capped by the room above the card's foot. **Narrow cards (exception to the height-only framing):** `S = band / 2.2 · min(1, w / 330)`, 0.82× at 272 px, unchanged from 330 px up: at full scale it went 16.7 px past a 272 px card | A direct flight (1.8 units/s, no lift-off arc) to a new centre daisy (x 0, y 0.05, h 0.62), wings folded side-on (84° / 77°); the camera follow eases to its default | 1.95–3.82 s |
| Spider | Walk, chase, scan and fetch goals and detour waypoints clamped to x ≤ min(1.13, xMax(w)) (binds only at 272 px, about 1.0); the pounce reaches at most 0.45 from the body; overscan to ±9 | Abandons its task, sets down a carried LED, walks (0.7 units/s) to (0, −0.2) in front of the arm's pedestal, faces you, legs re-step home, eyes dim to 0.3; the arm drops its plan, puts a held part away and parks; the motor spins down | 1.75–3.78 s |
| Octopus | Its body stays within ±(maxPan + w/2 − 12 − arm half-span − 16) px of the camera centre, eased back at ≤ 0.8 units/s; goals stop 0.15 short of the edge; rock cover and pounce landings outside are skipped or clamped; arms walled to (w − 24)/2 − 6 px from the body and 4 px above the foot; camera follow 0.9 → 1.4 (3.5 while stopping) | Out of the jar (peek 1.2 s, then 3 s out) or cover, crawls (≤ 0.4) or swims (≤ 0.8) to (0, 0.1), perched facing you, arms relaxed and gathered (±0.5 units), eyes open; the crab hides beside the nearest rock, the worms open; ink, plankton and sand clear twice as fast | 1.67–3.82 s; 3.82 s from the jar (6 s allowed) |

Frame test (`worlds-frame.mjs`, 3 min roaming plus every interaction twice): see gate 3 in the build report; 0 px past any edge at 272, 405, 607 and 959 px for all three.

### Measured after the founder fixes (production build, Arc 140T)

| | Budget | Measured |
| --- | --- | --- |
| Frame test, past any card edge | 0 px | 0 px for all three at 272, 405, 607, 959 px (within 12 px of an edge: butterfly 13.3 / 0.5 / 0.02 / 0.15%, spider 4.0 / 0 / 0 / 0%, octopus 15.6 / 3.6 / 0.1 / 0%) |
| Edge coverage at the new pan extremes | all covered | 4235 configurations, all covered |
| Text | 0 cover of the subdomain row | 0 frames for all three; contrast ≥ 6.7:1 (line), ≥ 10:1 (row), ≥ 12:1 (name) |
| Stop | ≤ 4 s (6 s from the jar), one frame reduced | octopus 2.88 s, butterfly 3.42 s, spider 3.10 s (app); harness worst 3.88 / 3.88 / 3.88 s; reduced 0.02 s |
| Reload while stopped | the still is the first live frame | mean difference 1.4–2.2 / 255 after a 1 px blur (the AVIF codec alone: about 1.0) |
| Idle while stopped | no rAF, no timers | 0 calls in 3 s |
| Speeds | no faster than the prototypes | every stop motion capped at its prototype's own maxima (butterfly flight 1.1, octopus swim 0.5, spider walk 0.62 / turn 3.2 rad/s); the frame's pan follows no faster than the creature (24 px/s to settle) and comes home at ≤ 80 px/s |
| Main thread, hovered creature, p95 | < 2 ms | octopus 1.6, butterfly 1.3, spider 1.3 ms |
| Main thread, all three in view, p95 | < 4 ms | 3.0–3.9 ms (closest to the budget with nothing hovered); 60 Hz held |
| Chunks, gzipped | flag > 30 KB | **octopus 32.3 KB (over the flag)**, spider 25.6, butterfly 25.0 |
| JS at load | < 200 KB before WebGL | 139.6 KB at load (was 138.3); about 177 KB before WebGL |
| Lighthouse mobile | ≥ 90, TBT ≤ 50 ms, LCP / CLS no worse | 92 ×3, TBT 10 ms, LCP 3.38 s (was 3.39), CLS 0; applied throttling 95, LCP 2.33 s (was 2.5) |
| Flashes | ≤ 3 / s | 0–3 in every stop and motion video |



- **Labs reads clearly at rest** (card only): the octopus's skin is lifted (tone + 0.14 × (0.07 + 0.5 × rim + 0.1 × N.z), off while camouflaged), the rocks are a shade darker (tone 0.42 → 0.36), and the jar's glaze catches the downwelling light (tone + 0.35 × (0.14 × N.z + 0.6 × (N·H)^22), dimmed where crusted) so its rim, lip and round body read. The deep water is unchanged. Kept: at 1024 px and wider the jar sits near or past the card's left edge in the centre pose (its place is the prototype's); it reads whenever the octopus goes home.
- **Studio's grass is calm** (card only): blade-tip brightening 1.25 → 0.82, specular 0.2 → 0.03, backlight 0.35 → 0.15, blade coverage thins toward the tip (1 − 0.45 v²), sward tone 0.62 → 0.52; flower blooms 1.4× so they read as flowers, still under half the butterfly's span. Checked at DPR 1 and 2.
- **The dev overlay** ("copy · 5 items") is the PlaceholderBadge of CLAUDE.md rule 1: `layout.tsx` loads it only when `NODE_ENV === "development"`, so neither its script nor its styles reach a production page. The founder's screenshot came from the dev server.
- **The forest's trees no longer look like the hero's light** (founder, during this round): the prototype's trunks were fills of fine vertical stripes brighter than the air, rising straight and fading upward, the same language as the light falling from the name. In card mode they are now four dark, forked silhouettes with a flared root, a slight lean and a branch stub, darker than an engraved forest mist (far ones 0.55, the nearest 1.0), with a faint horizontal hatch so every edge keeps line texture. The diagonal warm light shafts stay.
- **The butterfly's cursor follows the pointer** (founder: it stuck, froze and vanished above the grass): the sun glyph and its hold-still ring were drawn at the fingertip's world point, which did not exist above the grass or over the text, and stopped at this round's clamps. They are now drawn at the pointer anywhere over the card; the light comes from where the pointer's ray meets the clearing; only the point the butterfly lands on or follows is clamped.
- **Our own review found:**
  - The first live frame after a mount could be moved by the frame follow (28 px): the follow never moves on a frame that does not advance.
  - The vertical pan stayed lifted after the creature had been near the card's foot, carrying the world and the butterfly toward the text (the butterfly covered the subdomain row in 25.7% of frames): the vertical pan now always relaxes home.
  - On odd-width cards the still sat on a whole pixel and the canvas half a pixel off: both now centre on the same rounded pixel (`round(down, 50% − 512px)`, `lineOrigin()`, a constant half-pixel lens shift).
  - The subdomain row was measured as its stretched flex box (357 px) in some places and its text in others: the governor and the text gate now measure its text runs and dot.
  - The Stop control is the subline's last line (critique: it collided with the subline at 320 px, sat off its rhythm when stacked and drifted on scroll); a boot script sets the stored or reduced-motion state before first paint; it is hidden without script; a polite status line announces "Motion stopped." / "Motion playing.".
  - The spider's centre spot moved 0.25 toward the camera (y 0.05 → −0.2) so it no longer sits on the arm's pedestal.

## Changed in review

| Finding | Change |
| --- | --- |
| Spider's subdomain row at 4.45:1: the card's falling light is drawn over the world | Caps 0.22 / 0.06 / 0.12 → 0.20 / 0.05 / 0.09 (section 1) |
| Spider's parts bins repeated along the whole overscanned shelf: a printed strip | The prototype's nine bins only |
| Critique: the card's light bars gathered to full strength over the whole band, a second stripe system over the engraving ("barcode veil") | `.card::before` stays at 0.16 until 30% at 48 px above the foot, full only in the card's last strip and below it |
| Critique: lit letters took 35% of the accent (Labs went lavender); DESIGN: no accent as a text color | Lit letters brighten to paper; the accent is only the glow behind |
| Critique: the robot arm's raised gripper sat behind the subdomain row (about 1.5:1 at 360 and 390, in the still too) | Card only: the arm's tool point, wrist, gripper and anything held stay ≥ 16 px under the band's top at every parallax (a ceiling per bench depth, 1.26 → 0.94 world units); the elbow bends forward rather than rising past it. The supply line still runs |
| Critique: the shelf and bins sat 8–14 px under the subdomain row, read as a rule under the link | Card only: shelf at z 0.69 (was 1.02), tools and coil 0.24 lower; bin tops ≥ 24 px under the band's top |
| Critique: the bench front was the brightest large area, an even striped slab | Card only: the lamp's tone falls off along x 1.2 → 3.5 to 25% (coverage only past what a card shows, 4.6 → 6.6); bench front tone × 0.7 |
| Critique: the spider's scan label `GLYPH ‘R’` was a small accent label above the name (DESIGN) | Label removed; beam, brackets and the lit letter stay |
