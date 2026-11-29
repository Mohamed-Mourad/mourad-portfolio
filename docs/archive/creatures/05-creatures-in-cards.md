# mourad.com — the creatures in the arm cards

> **Partly superseded by [`06-creature-worlds.md`](06-creature-worlds.md)** (the world prototypes and three founder decisions, 22 Nov 2026): sections 1 (the slot, its masks and fades), 2 (when creatures run), 3's input table, focus points and touch showing, 4 (still size and mount timing) and 6's budgets. 06 lists what still holds here. Kept below unchanged, as the record of what shipped first.

Status: **built and reviewed** (22 Nov 2026). Written before the build; measurements and review changes are filled in below. This file supersedes the creature-slot row of `04-hero-revision.md` section A and the arm-card lines of `docs/plans/01-mourad.com.md`. Everything else in `04` stands.

**Skills that informed this file:** `frontend-design` (one idea: the creature is the card's own material, not a widget), `impeccable` `shape` in pinned mode (seed: none (pinned); the direction contract's thesis is unchanged), `emil-design-eng` and `animate` (when to run, what eases, what is instant), `choreograph` (the grid ripple leads, the creature follows; what stays still).

## Brief

- **The prototypes are the spec.** `experiments/creatures/{butterfly,spider,octopus}/index.html`, as approved. Look, behavior and timing are ported, not reinterpreted. Every visible change below has a reason that comes from living in the card, and is listed in [Changed from the prototypes](#changed-from-the-prototypes).
- **The creature is the reward; the border is the frame.** The contribution-grid ripple answers the pointer first. The creature answers a beat later and keeps answering for as long as you stay.
- **Nothing runs that nobody is looking at.** With nothing hovered or focused the page has zero animation frames requested, exactly as before.

## 1. The slot

### Size and placement

| | ≥ 1280 | 1024–1279 | 700–1023 (stacked) | < 700 (phones) |
| --- | --- | --- | --- | --- |
| Slot height | 240 px | 240 px | 240 px | 240 px |
| Slot width | the card's full width | the card's full width | the card's full width | the card's full width |
| Bleed | to the card's left, right and bottom edges (`margin: 0 calc(-1 * var(--card-pad)) calc(-1 * var(--card-pad))`) | same | same | same |
| Above it | the subdomain row, then 8 px (the 88 px top fade does the separating) | same | same | same |
| Peek (unchanged) | 184 px | 196 px | 328 px | 316 px |

- **240 px everywhere**, because the creatures were tuned in a slot 240 px tall and their card framing is set by the slot's height (below). The cards share their four subgrid rows as before, so the slot row starts at the same height in all three cards.
- **The framing depends on the height only.** In card mode each creature's scale is its prototype's height term: butterfly `S = 0.42 h`, spider `S = h / 2.35`, octopus `S = h / 1.45`. In the prototypes' own 606 × 240 card every creature was height-limited, so this is the framing they were tuned in. It also means the picture is the same at every card width: a wider card shows more of the empty plate at the sides, never a different creature. That is what lets one still serve every width.
- **The peek does not change**, so the cards' tops sit where they did. What changes is what falls below the fold:
  - ≥ 1024: nothing new on the first screen at 1440 × 900 (the slot starts about 888 px down, as the empty slot did). The creature is one short scroll away, and on screens taller than about 1 000 px it is on the first screen.
  - 700–1023: the first door's text and the top of its creature are on the first screen. The second door's name no longer is (it was, with an 88 px slot). Holding both is not possible at 768 × 1024 with a 240 px slot; the first creature is the better thing to show.
  - < 700: the first door's text and most of its creature (about 180 px of 240 at 390 × 844) are on the first screen.

### No pasted rectangle

The slot has no box, border, radius or background of its own.

- **It dissolves into the card.** A mask keeps the slot clear for its top 20 px and fades it in by 88 px, and fades it over 24 px at its left and right edges. The bottom is the card's own edge and is not faded: the creature's floor ends where the card ends, like a window sill.
- **The engraving's ground is the card's surface.** Where a creature's renderer paints an opaque ground (the spider's structure and the octopus's tank engrave over their own ground so solids hide what is behind them), that ground is `--bg-1`, read from the tokens. Everywhere else the canvas is transparent.
- **The card's light still reads.** `.card::before` is not changed. Where the creature draws nothing, the light falls through the slot as before and gathers at the card's foot.
- **Line phase is anchored to the slot's centre** (not its left edge), so the still and the live canvas agree on where every line falls at any width.

## 2. When creatures run

| State | What runs |
| --- | --- |
| **Still** | The slot shows its creature's still (an image). No script. |
| **Asleep** | The live canvas has replaced the still and holds its last frame. No loop, no timers. |
| **Awake** | The card is hovered, focused, or in its one touch showing. The creature runs at full rate and reacts to its input. |
| **Settling** | Its input has gone. The creature runs until it is back in its rest pose, then sleeps. |

- **At most one creature is awake.** Waking a card puts every other card to rest.
- **A settling creature never runs at full rate beside an awake one.** While another card is awake, a settling creature draws at 30 fps (its motion is frame-rate independent, so it settles at the same speed, just in fewer frames).
- **Settling ends within 12 s** however it is going (the longest is a butterfly finishing a flight). Past that the loop stops and the last frame stays.
- **No idle life in the cards.** The prototypes' stage idle (the butterfly's peeks every 4–8 s, the spider's tug every 5–9 s, the octopus's arm exploring and its 30 fps breathing) does not run in card mode. In stage mode it does.
- **Off screen or in a background tab, nothing runs** (IntersectionObserver and `visibilitychange`, as in the prototypes).

### Each creature's rest

| Creature | Settling | Rest pose (the still) |
| --- | --- | --- |
| Butterfly | Finishes any flight and lands, wings close to 84°, the camera orbits down to the 12° side view | Perched, side-on, wings folded, underside showing |
| Spider | Abandons any walk and walks back to the hub; the web rings down. Broken silk stays broken: it is repaired the next time the spider is woken, 2.2 s after it wakes | Head down at the hub, legs paired in the X, web at rest under its weight |
| Octopus | Swims home to the den. Once it is sitting, its breathing, arm coils, arm ripple, caustics and light shafts ease to a stop over about 1.2 s | Sitting at the den, arms out along the sand, eyes open |

## 3. Input

The pointer anywhere over the card drives the creature. The card (the `<a>`) is the host; positions are measured from the slot, so a pointer over the card's text is above the slot's top edge, as it was over the prototypes' card heads.

| Creature | The pointer is | Kept from the prototype |
| --- | --- | --- |
| Butterfly | The sun | Warming, basking, cooling, wary, alert clap, flee (> 650 px/s within 0.8 half-spans), investigate (still for 4.5 s), camera parallax |
| Spider | A lamp, and a touch on the silk | Lamp lighting, plucking and ringing silk, listening, investigating, wary, cutting (> 1 800 px/s), repair and rebuild while awake, camera parallax |
| Octopus | A fingertip on the front glass | Curious, hovering facing you, touching the glass (held still 0.6 s), jet home on a stroke > 2 400 px/s across it, camera parallax |

**The card is one link, always.** In card mode there is no `pointerdown` handler at all: no `preventDefault`, no butterfly warn tap, no spider tap (web-flexing, dragline), no octopus flash, nut drop or tap-to-touch. Every click and tap navigates. Stage mode keeps all of them.

### The wake, with the grid

`choreograph`: the ripple and the creature are one gesture with two parts, not two animations racing.

| t (ms from pointer enter) | What happens |
| --- | --- |
| 0 | The grid ripple starts from the nearest point on the perimeter (unchanged, `04` section B) |
| 140 | The creature receives its input (sun, lamp, fingertip). One ripple rise in: the first cells are lit before anything in the slot moves |
| 140–600 | The creature's first response eases in on its own springs: the butterfly's light comes up and its camera starts to rise, the spider's highlights swing to the lamp, the octopus contracts for its first stroke. Nothing in the slot moves fast while the ripple is travelling |
| 580 | The ripple has settled. The creature's larger moves (the butterfly's wings spreading, the octopus leaving the den) land after this |

Leaving within 140 ms never wakes the creature. Keyboard focus has no 140 ms hold: the grid appears at once (as specified in `04`) and the creature wakes in the same frame.

### Keyboard focus

Focus wakes the creature as if the pointer were resting at one point in the slot. Points are from the slot's centre, in units of the creature's scale `S` (so they hold at every width), with y down.

| Creature | Focus point | Why there |
| --- | --- | --- |
| Butterfly | (+0.55 S, −0.45 S) from the body: up and to the right | A sun high to one side. Close enough to wake and warm it (0.71 half-spans away), outside its wary range (< 0.6) and inside the range that never triggers an investigate flight (> 0.9) |
| Spider | (−1.0 S, −0.9 S) from the slot centre: up and to the left, above the web | A lamp over the bay: the highlights swing across the body and legs. Off the silk, so it plucks nothing |
| Octopus | (+0.3 S, −0.15 S) from the slot centre, on the front glass | A fingertip on the glass beside the den: it swims over, hovers facing it, and after 0.6 s an arm reaches up to touch it |

- Focus lives for **5 s**, then the creature settles to rest while the card stays focused, like the grid's shimmer (WCAG 2.2.2). Moving the pointer over the card wakes it again.
- **Blur puts it to rest** at once (it then settles).

### Touch (`hover: none`)

- The slot shows the still.
- After the visitor first scrolls or touches the page (so the load itself does no WebGL work), the first time a card is at least 60% in view (the same threshold as the grid's touch ripple), its creature comes alive for **3.5 s** with its focus point as the input (3.5 s is what the prototypes give a tap), then settles and sleeps. Once per card per page view.
- Nothing else runs on touch. A tap is a navigation.

### Reduced motion

- The prototypes' reduced paths: poses change without animation. Nothing flies, swims, jets, walks, rings or blinks.
- Without hover or focus the slot shows the rest pose (the still). With hover or focus the creature is drawn once in its awake pose (butterfly basking at 64° open lit by the sun, spider lit by the lamp, octopus hovering behind the glass), and once in its rest pose on leave. Each change is one drawn frame.
- On touch with reduced motion there is no showing: the still stays.

### Accessibility

- The slot stays `aria-hidden`. The canvases and the still are inside it; nothing in it is focusable. The still's `alt` is empty.
- The link's accessible name does not change ("Enter Labs, Open-source work…, labs.mourad.com").
- **Flashes.** Nothing flashes more than three times a second. The octopus's colour flash is a tap action and does not exist in the card; its jet blanch happens once per jet, and a jet is followed by at least 3.6 s hiding. The butterfly's warning flicks are a tap action and do not exist in the card; its alert clap has a 1.6 s cooldown.

## 4. Loading

| Step | When | What |
| --- | --- | --- |
| First paint | HTML | Each slot holds its still: `<picture>` with AVIF and WebP at 1× and 2×, 1024 × 240 CSS px, centred in the slot and cropped by it, the first card's eager with `fetchpriority="high"` (on phones it is in the first screen), the others `loading="lazy"` and low priority. The slot's height is fixed, so nothing shifts |
| Island | After the scripted entrance and idle, with `GridBorders` | `CreatureSlots`, a few KB: listeners on the three cards, nothing else |
| Preload | The pointer comes within 160 px of a card, or a card gets focus, or (touch) a card is first 60% in view | The engine and that creature's chunk are imported |
| Mount | Straight after the chunk arrives | The creature is built, its simulation is run forward to its rest state without drawing (spider web sag, octopus arms), the fonts are awaited, and one frame is drawn. In that same frame the canvas is shown and the still is hidden. Pose, colour and line phase match the still, so nothing is seen to change |
| Failure | No WebGL2, a shader that fails, or a lost context | The canvas is removed and the still stays. Nothing else changes |

The stills are generated from the creatures themselves by `scripts/creature-stills.mjs` (Playwright): each creature in card mode, run to rest, drawn at 1024 × 240 at DPR 1 and 2, written as AVIF and WebP into `apps/mourad/public/creatures/`. They are never drawn by hand.

## 5. The package: `packages/creatures`

- `src/engine/`: `math` (vectors, matrices), `Spring`, `prng`, GL helpers (programs, the mask target with depth and mip chain), the striation-lines pass and its bloom (one shader with the per-creature variants each prototype uses), palette and fonts read from the tokens, and `Specimen`, the host: canvases and DPR (capped at 2), resize, IntersectionObserver and page-visibility pausing, the run/sleep loop, pointer input and reduced motion.
- `src/butterfly/`, `src/spider/`, `src/octopus/`: each creature's simulation, rig, shaders and drawing. The renderers are not merged: they differ on purpose.
- `mountCreature(el, "labs" | "studio" | "robotics", { mode: "card" | "stage", host })` returns `{ wake(origin?), rest(), destroy(), ready }`. Each creature is its own dynamic chunk.
- **Frame-rate independent.** Every rate is per second. Per-frame blends in the prototypes are converted at 60 Hz (`1 − (1 − f)^(60·dt)`), so at 60 Hz nothing changes and at 30 or 120 Hz it moves the same.
- **Test hooks** in the port and in all three prototypes: `?fixed` (one 1/60 s step per drawn frame) and `?ts=` (time scale). Captures use them with the virtual 60 Hz clock in `scripts/review/stepper.mjs`.
- **Parity harness**: `packages/creatures/dev/` (Vite, dev only, not exported). Each creature's prototype beside the port, in stage and card mode.

## 6. Budgets

| | Budget | Measured |
| --- | --- | --- |
| JS before WebGL (first load) | < 200 KB | 174.5 KB gzipped; no creature code in it |
| Each creature chunk, gzipped | reported | octopus 16.3 KB, spider 16.0 KB, butterfly 14.7 KB, engine 4.2 KB, entry + island 1.9 KB |
| Stills (AVIF, 1× / 2×) | reported | Labs 11 / 30 KB, Studio 5 / 12 KB, Robotics 10 / 25 KB |
| Main-thread time per frame, awake creature (Intel Arc 140T laptop, production build) | < 2 ms | Host's own measure (JS + GL submit), mean / max: octopus 1.31 / 1.8 ms, butterfly 0.30 / 0.5 ms, spider 0.44 / 0.7 ms. Performance trace, rAF callbacks while hovered, p95: 1.85 / 0.51 / 0.81 ms; single-frame maxima 3.8 / 4.4 / 2.9 ms |
| Idle CPU with nothing hovered | 0 frames requested | 0 rAF in 2 s, all three creatures asleep. After leave: spider asleep in 7.4 s, octopus 11.1 s (after a jet), butterfly 12.0 s (after a flight, ends on the cap) |
| Lighthouse mobile, simulated | ≥ 90, LCP ≤ 2.0 s, CLS unchanged | 92; LCP 3.39 s (**fails**; before: 100, 0.91 s); TBT 12 ms; CLS 0 |
| Lighthouse mobile, applied throttling | | 94–95 (before 97–98); FCP 1.8 s (unchanged); LCP 2.5 s (**fails**; before 1.73 s); CLS 0 |

**The LCP gate fails on phones, and the cause is a decision, not a defect.** On a phone the first card's still is in the first screen and is now the largest thing painted, so it becomes the LCP element in place of the headline. It arrives about 0.7 s after the headline under 4G throttling. Already applied: quality-45 AVIF (a third of the bytes, indistinguishable at 2×), `fetchpriority="high"` on the first card only, the other stills lazy. A `<link rel=preload>` was tried and dropped: it delayed first paint by 0.45 s. The remaining options change the design or game the metric, so they are the founder's call (see the build report).

## Changed from the prototypes

| Prototype | Port (card mode) | Why (from the card) |
| --- | --- | --- |
| Scale `min(w·a, h·b)` | `h·b` | One still serves every card width; in the prototypes' card every creature was already height-limited, so the framing is the tuned one |
| Lines phased from the canvas's left edge | Phased from its centre | The still and the canvas must agree at any width |
| Spider and octopus ground read from the slot's computed background (transparent in the prototype card, so black) | `--bg-1`, the card's surface | The engraving's ground must be the card |
| Accent stop of each ramp hard-coded (the butterfly's was `#ff5a47`) | Read from `--labs`, `--studio`, `--robotics` (`#ff6a4d` for the butterfly) | Colours come from the tokens |
| Fonts from Google Fonts | The app's self-hosted families, read from `--serif` and `--mono`, awaited before text is drawn | Rule 2 |
| Tap actions, `preventDefault` | None in card mode | The card is one link |
| Stage idle in the card (peeks, tugs, exploring, 30 fps breathing) | None in card mode | Zero CPU when nothing is hovered |
| Octopus never stops | Settles at home and stops | Same |
| Octopus entrance (out of the jar) on load | Starts at rest at the den | The still is the first paint; the card has no entrance |
| State readout always shown, 16 px from the slot's right edge | Shown only while awake (fades over about 0.3 s, `1 − e^(−8t)`), at the card's padding (24 px, 16 px on phones) | One still serves every width and cannot carry a right-aligned label; at rest the card stays as quiet as before. While awake it lines up with the card's text column |
| Per-frame blends (`lerp(x, y, 0.6)` per frame) | Per-second rates, equal at 60 Hz | Frame-rate independence |
| Reduced path stops one frame early (octopus stays in the jar, dim) | One more frame is drawn after the pose change | A bug: the reduced still must show the pose |
| Butterfly plate: a field of faint lines over the whole canvas | In card mode the field fades out with the plate's own radial tone | Over a 1024 px still and any card width, the uniform field read as a pasted rectangle |
| Readout ink 0.45 | 0.62 | Over the creatures' striated floors 0.45 fell to about 4:1 |
| Octopus arms: never at rest | In card mode their motion is scaled by `calm` and freezes with it; before the still, 7.5 s of draping at full rate with the arms' time base held at 12 s | The prototype's arm chains keep a small limit-cycle jitter forever; 12 s is the pose the prototype's card rests in |
| Octopus blink and arm-exploring timers run from load | Re-armed on each wake (blink ≥ 3 s, explore ≥ 7 s later) | Otherwise it blinks the moment the card wakes |
| Spider light compared with an un-normalised default | Compared with the normalised vector | A prototype bug that kept it from ever sleeping; nothing drawn changes |
| Spider repairs on the wall clock | On its own clock, and a pending repair keeps the loop running | Otherwise a sleeping loop would never start the repair |

## Changed in review

| Finding | Change |
| --- | --- |
| Hover, keep focus, leave: the focus window had already lapsed, so the creature ran until blur | Leaving a still-focused card returns the creature to its focus point with a fresh 5 s window |
| Reduced motion: the readout kept card-mode creatures from settling, so hovering looped at 60 fps | Under reduced motion the readout snaps with the pose; one frame per change |
| Settling beside an awake creature drew at about 20 fps (a 33 ms timer, then a frame) | It skips display frames until 31 ms have passed: 30 fps |
| The octopus tank's top rim drew a hard line across the top of the Labs slot | The slot's top mask is clear for 20 px and full at 88 px (was 0 → 64 px) |
| Touch showing mounted the octopus during page load (TBT 210 ms) | Touch showings wait for the first scroll or touch on the page (TBT back to 12 ms) |
| The stills were lazy and low priority, and became LCP on phones | First card eager and high priority; AVIF quality 45 |

Not changed, with reasons: the spider's columns and the octopus's tank are solids and hide the card's light where they stand (they are the creatures' own world, ported as approved; the light falls through everywhere else); the pointer-speed smoothing is per event, as in all three prototypes, so the flee, cut and jet thresholds keep their tuned feel.
