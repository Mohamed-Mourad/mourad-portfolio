# Prompt 03: the creatures in the arm cards

How to run: open Claude Code at the repo root and paste everything below the line. Branch `feat/creatures` from `feat/mourad-hero`.

---

Each arm card on mourad.com has an empty creature slot (`data-creature-slot="labs|studio|robotics"`). The three creatures now exist as finished, founder-approved prototypes in `experiments/creatures/`:

- Labs: an octopus
- Studio: a butterfly
- Robotics: a spider

Move them into a shared package and bring them to life in the cards. They should feel like they were always part of the hero.

## What you're starting from

- `experiments/creatures/{butterfly,spider,octopus}/index.html` are standalone prototypes with no build step. Each one has:
  - a full **stage** mode (large, with anatomy labels and readouts)
  - a **compact** card mode (`#card` / `#slot`)
- Open each one in a browser and read `experiments/creatures/README.md` end to end. It documents every behavior, its trigger, and how each creature is built.
- **The prototypes are the spec.** Their look, behavior and timing were tuned over many review rounds:
  - the butterfly's calm flight and side view at rest
  - the spider's feet on threads and its weight
  - the octopus's pulsing swim and free-flowing arms
- **Port; don't reinterpret.** Changing anything visible needs a reason that comes from integrating into the card, and it goes in the spec.
- **Clean-room rules** (README) still apply. Nothing from other illustration libraries.

## Step 0: references

1. Re-read `CLAUDE.md`, `docs/plans/00-overview.md`, `docs/plans/01-mourad.com.md`, everything in `docs/design/mourad-com/`, and the hero code in `apps/mourad/app/_hero/`.
2. Capture the prototypes' card mode at the card's real size, saved as `docs/design/mourad-com/screens/creatures-ref-*`:
   - stills at rest
   - stills and a short video while the cursor moves over the card
   - a reduced-motion still
3. **Judge timing at true speed.** Headless or software-rendered browsers draw slowly, which makes motion look calmer than it is. The octopus has `?fixed`: one 60 Hz step per drawn frame. Add the same test hook to the other two, and use it for every timing judgment in this prompt.

## Step 1: write the spec first

Write `docs/design/mourad-com/05-creatures-in-cards.md` with exact values. Use `frontend-design`, `/impeccable shape` (pinned direction), `emil-design-eng`, `animate` and `choreograph`. Update the arm-card lines in `docs/plans/01-mourad.com.md`, which still describe the old card ideas. Then build without stopping, unless something conflicts with the plans and needs my decision.

The spec decides:

1. **Slot size and placement at every breakpoint.**
   - Today the slot is 132 / 88 / 64 px tall. That's too short: the creatures were tuned in a slot at least 240 px tall.
   - Find the size that does them justice without breaking the cards' shared baseline grid or pushing the cards off the first screen more than the plan allows.
   - Consider letting the slot bleed to the card edges.
   - **No pasted rectangle.** The slot must not read as a separate box. Where it meets the card, it dissolves into the card's surface, and the card's falling light (`.card::before`) still reads.
2. **When creatures run** (rules below).
3. **How card input maps to each creature** (rules below).
4. **Touch, keyboard focus and reduced motion.**
5. **Loading**, and the still shown before the live creature loads.

## Step 2: `packages/creatures`

- **Framework-free core.** TypeScript (strict), raw WebGL2 as in the prototypes, no three.js and no React in the core.
- **Two layers:**
  - `src/engine/`: math, `Spring`, GL helpers, the striation-lines pass and bloom, and a `Specimen` host. The host owns:
    - canvases and DPR (cap at 2), resize handling
    - IntersectionObserver and page-visibility pausing
    - the run/sleep loop, pointer input and reduced motion
  - `src/butterfly/`, `src/spider/`, `src/octopus/`: each creature's simulation, rig, shaders and drawing.
- **Extract only what is truly identical.** The renderers differ on purpose (for example, the octopus has a shadow pass). Don't force a shared abstraction that changes how any creature looks.
- **Frame-rate independent.** Every rate is per second, never per frame, so a creature moves the same at 30, 60 and 120 Hz. The octopus already works this way; check the other two.
- **API:** `mountCreature(el, "labs" | "studio" | "robotics", { mode: "card" | "stage", host })` returns `{ wake(origin?), rest(), destroy() }`.
  - Each creature is its own dynamic chunk.
  - Port the stage mode too. The subdomain heroes will use it later, but don't build those sites now.
- **Parity harness.** Add a dev-only page in the package (not shipped) that shows the ported creature in stage and card mode beside the prototype's `index.html`.
- **Colors come from the tokens.** Each creature's color ramp ends in its arm's accent; read `--labs`, `--studio` and `--robotics` from the tokens rather than hard-coding them. The engraving's background must equal the card's surface color exactly.
- **Labels and readouts** use the app's self-hosted fonts (wait for `document.fonts` before drawing text). The Google Fonts link exists only in the prototypes.

## Step 3: into the cards

### Running

- **Zero CPU when nothing is hovered.** At most one creature runs at full rate: the one whose card is hovered or focused.
  - On leave, a creature settles into its rest pose and then stops its loop: the butterfly and spider sleep, and the octopus swims home and goes still.
  - Its last frame stays on screen. Nothing loops off-screen.
- **First paint is a still.** Each slot first shows a still of its creature at rest (AVIF or WebP at 1× and 2×).
  - Generate the stills from the creatures themselves with a script in `scripts/` (Playwright). Never draw them by hand.
  - The live canvas replaces the still with no jump in pose or color.
  - LCP and CLS must not change.
- **Loading.** Load the engine and creatures after the hero's scripted entrance and idle, the same way `GridBorders` loads. Preload a creature's chunk when the pointer approaches its card.
- **Failure.** If the WebGL context is lost or WebGL2 is unavailable, the still stays and nothing breaks.

### Input

- The pointer anywhere over the card drives the creature (`host` is the card):
  - the sun for the butterfly
  - the lamp for the spider
  - a fingertip on the glass for the octopus
- Fast-stroke startle reactions stay: the butterfly flees and the octopus jets home.
- **The card is one link, always.** Every click or tap navigates. In card mode:
  - remove every `preventDefault`
  - remove every tap action: the butterfly's warn tap, the spider's tap, and the octopus's flash, nut drop and tap-to-touch
  - the prototypes' `card.addEventListener('click', e => e.preventDefault())` is demo-only
- **Keyboard focus** wakes the creature as if the cursor were resting at a sensible point in the slot. Specify each creature's point in the spec. Blur puts it to rest.
- **The wake starts with the contribution-grid ripple** and doesn't compete with it. The creature is the reward; the border is the frame.

### Touch, reduced motion, accessibility

- **Touch** (`hover: none`): show the still. The first time a card is mostly in view, the creature comes alive briefly (specify how long) and then rests. Spend the battery once, not continuously.
- **Reduced motion:** the prototypes' reduced paths change poses without animation. With hover or focus, the creature shows its awake pose; without, its rest pose. Nothing flies, swims or jets.
- **Accessibility:** the slot stays `aria-hidden`, nothing in it is focusable, and the link's accessible name doesn't change. Nothing flashes more than 3 times per second; check the octopus's colour flash and the butterfly's clap.

### Budgets

- JS before WebGL stays under 200 KB. Measure each creature chunk gzipped and report it.
- Under 2 ms of main-thread time per frame for the running creature on a mid-range laptop. Report it from a Performance trace.
- Zero idle CPU with nothing hovered.
- Lighthouse mobile at least 90, LCP at most 2.0 s.

Add a line to `experiments/creatures/README.md` pointing to the package. Keep the prototypes as the reference; don't delete them.

## Review gates (all must pass; fix every finding and re-run until clean)

1. **Build:** typecheck, lint and build all pass.
2. **Parity:**
   - Same-size captures of each prototype's card mode and the app's card: at rest, mid-wake and awake.
   - Short `?fixed` frame sequences while the pointer moves, for both.
   - Put them side by side. Look, shape, timing and behavior must match. Write down every difference you kept, with the reason.
3. **Screenshots:**
   - `after-creatures-*.png` at 1440, 1024, 768, 390 and 360 px.
   - Each card's hover and keyboard-focus states at 1440 px.
   - A reduced-motion set.
4. **Motion:**
   - A video of each card: hover enter, life, leave and settle.
   - `review-animations` on all creature and integration code.
   - Check specifically that nothing moves faster than the prototypes do at `?fixed`.
5. **Accessibility:** `web-design-guidelines` on the changed files, including focus visibility on all three cards.
6. **Impeccable:** `/impeccable critique`, `audit` and `polish` on the hero with the creatures in it. The critique checks specifically that:
   - the slots read as part of the cards, not as embedded widgets
   - nothing reads as generic or AI-made
7. **Performance:** the numbers listed under Budgets, from the production build.
8. **Finish:** Impeccable's finish review updates `DESIGN.md`.

**Report:** the before and after screenshot paths, the parity sheets, each gate's result with its numbers, the chunk sizes, and every value you changed from the prototypes, with the reason. Keep it short.
