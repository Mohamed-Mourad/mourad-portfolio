# Prompt 04: the creature worlds in the arm cards

How to run: open Claude Code at the repo root and paste everything below the line. Branch `feat/creature-worlds` from `feat/creatures`.

---

Prompt 03 put the three creatures into the arm cards. Since then, the founder has approved a second set of prototypes in `experiments/creatures/worlds/`:

- **Studio:** a butterfly in a forest clearing
- **Robotics:** a robot spider on a robotics workbench with a desk robot arm
- **Labs:** an octopus on the deep seabed with its jar, rocks, tube worms and a crab

Each creature now lives in a small world. It roams that world on its own and has several cursor interactions to discover. Replace the creatures in `packages/creatures` and in the cards with these worlds.

This prompt also brings three founder decisions that change `05-creatures-in-cards.md`:

1. **The creatures roam while their card is on screen.** No more "zero CPU when nothing is hovered" (see Running).
2. **No empty space on any side.** However the world moves, tilts or follows its creature, the slot is always fully covered by the world.
3. **The creatures may touch the text.** A creature may pass over the card's text, nudge its letters or rest on them. It must keep this minimal, so the text is never hidden for long.

## What you're starting from

- **The new spec:** `experiments/creatures/worlds/{butterfly,spider,octopus}/index.html`. Each folder also has a `preview.png`.
  - Open each prototype in a browser, both stage and card. Read `experiments/creatures/worlds/README.md` end to end: it lists every behavior, interaction and test hook.
  - **The prototypes are the spec.** Port; don't reinterpret. Any visible change needs a reason that comes from the card, and goes in the spec.
- **What is shipped:** `packages/creatures` and `docs/design/mourad-com/05-creatures-in-cards.md`. These ported the first prototypes (`experiments/creatures/{butterfly,spider,octopus}/`). Keep everything in 05 that still holds; replace what the worlds and these decisions change.
- **The founder's screenshot:** `docs/design/mourad-com/screens/founder-note-04-text-clip.png`, the Studio card today. The butterfly's wing vanishes where it crosses the text area (the slot's top mask). The slot's edges also show empty card around the engraving. Both are what this prompt fixes.
- **The clean-room rules** in `experiments/creatures/README.md` still apply.

## Step 0: references

1. Re-read:
   - `CLAUDE.md` and `DESIGN.md`
   - `docs/plans/00-overview.md` and `docs/plans/01-mourad.com.md`
   - everything in `docs/design/mourad-com/`
   - `packages/creatures`
   - `apps/mourad/app/_hero/`, especially `ArmCard.tsx` and `CreatureSlots.tsx`
2. Capture each world prototype's card mode at the card's real size, saved as `docs/design/mourad-com/screens/worlds-ref-*`:
   - stills, with no pointer
   - `?fixed` frame sequences while it roams
   - each hover interaction
   - a reduced-motion still
3. **Judge timing only at true speed.** Software renderers draw slowly, so motion looks calmer than it is.
   - All three prototypes take `?fixed`.
   - The octopus also has capture hooks: `?warm=`, `?lamp=x,y`, `?threat=` and `?home=`. Add equivalents to the port. Add `?warm=` to the butterfly and spider too, so any moment can be captured without waiting for it.

## Step 1: the spec

Write `docs/design/mourad-com/06-creature-worlds.md` with exact values, then update `05` so it says which of its sections 06 supersedes.

- Use `frontend-design`, `/impeccable shape` (pinned direction), `emil-design-eng`, `animate` and `choreograph`.
- Update the arm-card lines in `docs/plans/01-mourad.com.md`.
- Then build without stopping, unless something conflicts with the plans and needs my decision.

The spec decides everything below.

### 1. Running: the creatures roam while on screen

This replaces 05 section 2. A card's creature lives its idle life while its card is in view: roaming, working, gardening. That is the point of the worlds.

- **Hovered or focused card:** full rate.
- **Other cards in view:** 30 fps. Frame-rate independence keeps their motion identical, just in fewer frames.
- **Off screen, background tab, or a card less than about 20% in view:** nothing runs. The creature resumes exactly where it was.
- **Touch (`hover: none`):** a creature roams at 30 fps while its card is at least 60% in view. After 20 s without scroll or touch on the page, it settles and sleeps until the next scroll or touch. Spend the battery when someone is looking.
- **First paint is still a still.** The stills script captures each world from a fixed, seeded state. The live creature mounts in exactly that state, so the swap shows no jump. Roaming starts after the swap, easing in.
- **Mounting.** The roaming creatures must not cost the load:
  - Mount after the hero's entrance and idle, as now.
  - Mount the first visible card's creature on the first `requestIdleCallback` after that, and the others as they come into view.
  - Never mount during the first paint or the scripted entrance.
  - Check TBT and LCP against today's numbers.

### 2. No empty space on any side

When the world moves, tilts, pans, zooms or follows its creature, no side of the slot may ever show empty card, a hard world edge, or a band where the engraving stops.

- **Overscan every world.** Ground, plants, bench, seabed, rocks and backdrop extend well past what the camera can see. Check the furthest point of:
  - pointer parallax (azimuth and elevation, both directions)
  - camera follow, including its clamps
  - the zoom and orbit each creature uses (for example, the butterfly's camera rising for basking)
  - every card width from 320 px to the widest card at 1920 px
  - the 1024 px still
- **Far edges fade, never cut.** Where a world ends in depth, it ends in its own atmosphere: fog in the deep sea, shade under the canopy, the lab's falloff into the dark. It never ends as a visible edge.
- **The top of the slot.** The world continues up behind the text (see the next section). Under the text it darkens enough to keep body text at 4.5:1 and the title at 3:1. The darkening is part of the world's own light (the dark water, the canopy, the falloff of the bench lamp), not a pasted gradient.
- **Remove the 24 px side fades.** With full coverage they are not needed, and they showed the card through. Keep a soft vignette only if it reads as the world's own light.
- **Test it automatically.** Add a script in `scripts/review/` that drives each creature, at every breakpoint, to the extremes listed above. It samples the canvas's outer 4 px on all four sides and fails if any sample is bare background (coverage alpha near 0) or if the engraving's line density drops to nothing along an edge. Run it in CI-style for each gate.

### 3. The creatures and the text

Today the slot's mask hides a creature wherever it crosses the text (see the founder's screenshot). Instead:

- **The creature layer covers the whole card.** The text stays legible and stays a real link.
  - Decide in the spec how the creature draws in front of or behind the text, and how the slot's canvas extends under the text without blocking the link's hit area. For example, a canvas that ignores pointer input, with the input read from the card as today.
  - The world's ground stays in the lower part. The creature and what it carries (a shell, an LED, the laser dot's light) may cross the text area.
- **Letters may react.** Split the title, and the description if it helps, into per-letter spans. Keep the link's accessible name unchanged: the visible spans are `aria-hidden` and the real text is still in the DOM for assistive tech. Then a creature may:
  - nudge a letter as it passes: at most 3 px translation and 4° rotation, springing back within 600 ms
  - stand or rest on the title's letters: the butterfly can perch on a letter's top as one of its rest spots; the octopus can curl an arm tip over the edge of a letter; the robot arm can tap a letter
  - glance at, scan or light up a letter: the spider can scan a letter it is pointed at; the lantern lights the letters it passes

  Pick what suits each creature, and design it as minimal and rare. It is a wink, not a feature.
- **Hard limits** (write them as numbers in the spec and enforce them in code):
  - A creature covers no more than 15% of the title's glyph area at any moment, and never covers the subdomain row (`studio.mourad.com ↗`).
  - It stays over any text for no more than 2 s at a time. A rest on a letter counts and is capped at 4 s, after which it leaves.
  - Text interactions happen at most once every 20 s per card.
  - Reduced motion: no letter moves and no creature crosses the text.
- **Measure it.** Extend the review script to log, per creature over 3 minutes of roaming plus scripted hover play:
  - the share of frames in which any text is covered
  - the longest continuous cover
  - the largest letter displacement

  All must be inside the limits.

### 4. Input in the card

The card is still one link: every click and tap navigates, with no `preventDefault` and no tap actions in card mode. Hover interactions all come across.

| Creature | In the card (hover) | Stage only (taps) |
| --- | --- | --- |
| Butterfly | Sun and fingertip: basking, following, landing on the fingertip when held still, pointing at a flower, swipe to flee | Tap to warn, tap the ground to grow a flower |
| Spider | Laser pointer: chase and pounce, point-and-hold to scan and name, circle to dance, swipe for the emergency stop | Tap the bench to drop an LED |
| Octopus | Lantern: reveal, plankton glow, curiosity, hold still to touch, worms and crab reacting, swipe to hide in the nearest cover with camouflage | Tap the sand to drop a shell, tap it for the display |

- The octopus prototype also binds `pointerdown` in its compact mode. Remove that in card mode.
- **Keyboard focus** wakes the creature as if the pointer were resting at a good point. Define a new point per creature for the worlds. It lasts 5 s; blur ends it. The creature goes back to roaming, not to a frozen rest.
- **The wake still follows the contribution-grid ripple** (05 section 3). The creature is the reward; the border is the frame.
- **Touch:** while it roams, the card has no input. The focus-point showing from 05 can stay if it adds something; decide in the spec.

### 5. Reduced motion

Use each prototype's reduced path, but decide in the spec whether it suits a card:

- **Octopus:** rests at its porch. Fine.
- **Butterfly and spider:** they cut between perches or tasks every few seconds without moving.

In a card, under reduced motion, it is likely better that each creature holds one pose and changes only on hover (awake pose) and leave (rest pose), one frame per change, as 05 does. Nothing roams, flies, swims, jets, walks or crosses the text.

## Step 2: the package

- **Replace the creatures in `packages/creatures`** with ports of the world prototypes: simulation, world, renderer and drawing for each. Keep `src/engine/` and the `mountCreature()` API.
  - Extend `wake()`/`rest()` with whatever roaming needs, and document it in the spec.
  - Extract only what is truly identical. The renderers still differ on purpose:
    - the octopus: shadow map, fog, lantern, opaque jar, squeeze deformation in the vertex shader
    - the butterfly: grass in the vertex shader, procedural branch and leaves
    - the spider: workbench solids, arm capsule clearance
- **Frame-rate independent**, per-second rates only. Check every timer and every per-frame blend in the new prototypes.
- **Colours come from the tokens:** each ramp ends in its arm's accent. The engraving's darkest value equals the card surface.
- **Test hooks:** `?fixed`, `?ts=` and `?warm=` for all three; the octopus's `?lamp=`, `?threat=` and `?home=`. Dev and test only.
- **Parity harness:** point `packages/creatures/dev/` at the world prototypes. Keep a way to open the first set for history, but parity is now judged against `worlds/`.
- **Stills:** regenerate with `scripts/creature-stills.mjs` from the seeded mount state, at 1024 × 240 or whatever slot size 06 sets, and at the card's full size if the canvas now extends under the text.

## Budgets

The worlds are heavier than the first creatures, and now up to three can run at once. Measure on the production build and a mid-range laptop (the same Intel Arc 140T machine as 05). Also measure on a real mid-range Android phone if you can reach one; if not, say so.

| | Budget |
| --- | --- |
| JS before WebGL (first load) | < 200 KB, no creature code |
| Each creature chunk, gzipped | report it; flag any over 30 KB |
| Main thread, the hovered creature | < 2 ms per frame at p95 |
| Main thread, all creatures in view together (one hovered, others at 30 fps) | < 4 ms per frame at p95 |
| GPU | report frame times. The octopus (shadow map with PCF, about 100 draw calls, a 12k-vertex seabed) is the one to watch |
| Idle | nothing runs off screen or in a background tab; on touch, sleep after 20 s without scroll or touch |
| Lighthouse mobile | ≥ 90 and TBT ≤ 50 ms; LCP and CLS no worse than today's measured values (05 section 6) |

**Cuts allowed if the budget fails,** as long as parity holds and the cut is listed in the spec:

- shadow-map resolution, or PCF taps on the ground
- seabed and grass tessellation
- instancing (rocks, shells, flowers, crab legs, grass)
- fewer marine-snow particles
- a lower DPR for creatures not hovered

## Review gates (all must pass; fix every finding and re-run until clean)

1. **Build:** typecheck, lint and build all pass.
2. **Parity:** same-size captures of each world prototype's card mode and the app's card, side by side:
   - at rest
   - roaming (`?fixed` sequences)
   - each hover interaction
   - the startle
   - reduced motion

   Look, timing and behavior must match. Write down every difference you kept, with the reason.
3. **Edge coverage:** the edge script passes at every breakpoint and every camera extreme, for all three creatures. Include its sample sheets.
4. **Text:**
   - The text script's numbers are inside the limits.
   - Screenshots of each creature's text interaction.
   - Contrast of the title, description and subdomain row measured over the world at its brightest under them: 4.5:1 for body text, 3:1 for the title.
5. **Screenshots:**
   - `after-worlds-*.png` at 1920, 1440, 1024, 768, 390 and 360 px
   - each card's hover and keyboard-focus states at 1440 px
   - a reduced-motion set
6. **Motion:**
   - A 30 s video of each card roaming, then hover enter, interactions and leave.
   - `review-animations` on all creature and integration code.
   - Nothing moves faster than the prototypes do at `?fixed`.
7. **Accessibility:**
   - `web-design-guidelines` on the changed files.
   - The link's accessible name is unchanged (check it with the accessibility tree, not by reading code).
   - Focus is visible on all three cards.
   - Nothing flashes more than 3 times per second. Check the octopus's ink and camouflage, the spider's LED row and celebration, and the butterfly's clap.
8. **Impeccable:** `/impeccable critique`, `audit` and `polish` on the hero with the worlds in it. The critique checks specifically that:
   - each world reads as the card's own material, not an embedded widget
   - the text interactions read as a wink and never as clutter
   - nothing reads as generic or AI-made
9. **Performance:** the Budgets table, from the production build.
10. **Finish:** Impeccable's finish review updates `DESIGN.md`.

Add a line to `experiments/creatures/README.md` pointing to the ported worlds. Keep both prototype sets in the repo; don't delete them.

**Report:**

- before and after screenshot paths
- the parity sheets
- the edge-coverage sheets
- the text numbers
- each gate's result, with its numbers
- chunk sizes and frame times
- every value you changed from the prototypes, with the reason

Keep it short.
