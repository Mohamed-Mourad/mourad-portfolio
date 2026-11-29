# Prompt 02: mourad.com hero revision

How to run: open Claude Code at the repo root and paste everything below the line. It works on the existing `feat/mourad-hero` branch.

---

The mourad.com hero is built, but the founder isn't convinced, and they're right. Revise it so it's unbelievably good on this pass. Don't defer anything to a later polish pass.

## What's wrong (founder's review, confirmed)

1. **The arm cards read as AI slop.** Each one is a tablet-style frame around a generic line diagram labeled "SAMPLE". They're neither real device mockups nor professionally designed UI cards. They promise content that doesn't exist.
2. **The card hover is harsh.** A 4px solid, fully saturated accent ring. It's glaring.
3. **The hero has no single idea.** It's a collection of borrowed parts. The strongest element is the giant Instrument Serif MOURAD filled with vertical striation lines; build around it.
4. **The dashed outlines around the headline and side text** (`data-placeholder` styling) make the page look broken in every screenshot.

## Step 0

Re-read `CLAUDE.md`, `docs/plans/01-mourad.com.md` and everything in `docs/design/mourad-com/`. Run Impeccable's context loader. Open http://localhost:3000 and take screenshots at 1440 and 390 px of the current state, including a card hover, and save them as `before-*.png` in `docs/design/mourad-com/screens/`.

## Step 1: write the revision spec first

Write `docs/design/mourad-com/04-hero-revision.md` covering each change below with exact values (sizes, timings, easings, colors, opacities). Use `frontend-design`, `/impeccable shape` (pinned direction), `emil-design-eng`, `animate` and `choreograph`. Then implement it without stopping, unless you find a conflict with the plans that I need to decide.

## The changes

### A. The arm cards become type-led doors

- **Remove** the device frame, the bezel, the fake diagrams and the "SAMPLE" / "CONCEPT" labels entirely.
- Each card holds:
  - the arm name large, in Instrument Serif
  - one line on what the arm does, in Geist (keep the current copy direction, and mark it as placeholder copy in code)
  - the subdomain in Geist Mono with the ↗ arrow
  - a small accent dot
- **Reserve a creature slot.** Each card gets an empty region (`data-creature-slot="labs|studio|robotics"`) where an animated creature will live later. Until then, fill the slot with a quiet patch of the same striation-line material as the MOURAD wordmark. No placeholder illustrations and no fake UI.
- **Square corners** (0 to 2px radius), so the grid border below sits cleanly.
- **Remove the tilt** on the Robotics card. The creatures will carry the personality later.
- The three cards align to one baseline and grid. Check them at every breakpoint.

### B. Hover and focus: the contribution-grid border

This replaces the solid ring. Picture the GitHub contributions grid wrapped around the card.

- **Shape:** two rows of small square cells trace the card's whole perimeter, just outside its edge. Start with 5px cells and a 2px gap, and tune by eye. The cell count follows the card size, and the corners resolve cleanly with no half cells.
- **Levels:** like GitHub's 5 contribution levels (0–4), each cell holds one level. Over time, cells drift between levels with smoothed noise, so the border breathes and shimmers. It must never flicker. A cell changes level about every 600–1400 ms with a roughly 250 ms crossfade, and neighbors are loosely correlated so patterns move across the grid.
- **Color: one per arm.** Labs `#2f6bff`, Studio `#ff6a4d`, Robotics `#ffd21f`. The arm accents exist for exactly this moment, when an arm "wakes up" before you enter it. Keep it calm:
  - Map levels 0–4 to the accent at about 0, 0.10, 0.22, 0.38 and 0.60 opacity on the dark background. Tune these so that nothing is eye-straining.
  - Most cells should sit at levels 0–2. Weight the distribution, and keep level 4 rare.
  - Check that `#ffd21f` doesn't glare on dark. Robotics may need lower opacities than the others.
- **Enter:** the cells light up as a ripple that starts from the side the cursor entered and runs around the perimeter in about 350–450 ms, then settles into the idle shimmer.
- **Leave:** fade all cells to 0 over about 200 ms.
- **Press:** a brief brightness pulse, one level up across the whole grid for about 120 ms.
- **Keyboard focus:** `:focus-visible` triggers the same grid **plus** a 1px solid accent outline, so focus meets WCAG 2.2 focus-appearance requirements on its own.
- **Touch devices** (no hover): when a card first scrolls into view, play one ripple and then hold a faint static grid at levels 0–1. On tap, run the press pulse.
- **Reduced motion:** no ripple and no shimmer. Fade a static grid in on hover and focus, and out on leave.
- **Implementation:**
  - Draw the cells on one canvas per card, or one shared overlay canvas, sized for device pixel ratio. **Never use hundreds of DOM nodes.**
  - Run `requestAnimationFrame` only while a grid is visible or fading. Idle CPU must be zero when nothing is hovered.
  - Budget under 1 ms per frame for all grids together. Check it with `animation-performance` and a Performance trace.
  - Nothing flashes more than 3 times per second (WCAG 2.3.1).

### C. Make the hero one idea

The striated MOURAD wordmark is the hero moment. Give it one restrained interaction, using `find-animation-opportunities` to justify it. For example, the vertical lines brighten and slightly thicken in a soft radius around the cursor, like light passing through reeds. Keep it subtle, lerped, and at zero cost when the cursor is still. Everything else on the page stays quiet. Remove or simplify anything that competes with the wordmark.

### D. Placeholder marking that doesn't break the design

Delete the dashed `data-placeholder` outlines. In development only, show a small fixed badge in one corner that reads "Placeholder copy · N items" and lists the elements on hover. Keep `data-placeholder` attributes in the markup for tracking. Update the rule in `CLAUDE.md` to describe this new convention.

## Review gates (all must pass; fix every finding and re-run until clean)

1. Typecheck, lint and build all pass.
2. **Screenshots** saved as `after-*.png` at 1440, 1024, 768, 390 and 360 px. Also capture each card's hover state and keyboard-focus state at 1440 px, plus a reduced-motion version. Put each before and after side by side, and look at them critically.
3. **Motion:** record a short video of each card's hover enter, idle shimmer and leave. Run `review-animations` on all the motion code, and fix everything it flags.
4. **Accessibility:** run `web-design-guidelines` on the changed files. Check contrast for all text and for the focus outline.
5. **Impeccable:** run `/impeccable critique`, `/impeccable audit` and `/impeccable polish` on the hero. In the critique, check specifically that nothing reads as generic or AI-made.
6. **Performance:** Lighthouse mobile on the production build must score at least 90, with LCP at most 2.0 s. Record the grid cost per frame and idle CPU from a Performance trace.
7. **Finish:** Impeccable's finish review updates `DESIGN.md`.

**Report:** the before and after screenshot paths, each gate's result with its numbers, and every value you tuned away from this prompt, with the reason. Keep it short.
