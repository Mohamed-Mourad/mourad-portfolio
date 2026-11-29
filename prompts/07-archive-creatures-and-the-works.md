# Prompt 07: archive the creatures, then "the works"

How to run: open Claude Code at the repo root, on branch `feat/the-works`, and paste everything below the line.

---

The founder has decided to stop the creatures. Each creature was a metaphor for its arm, and most visitors would not get it. A card that needs a caption to explain its picture fails the 10-second test in `PRODUCT.md`. The work is **archived, not deleted**. The cards get a new idea, "the works":

> The lines that fall from the MOURAD letters continue into each card and build that arm's work, in the same engraved line language.

This prompt has three parts:

1. **Archive** all creature work so it can be restored. Mostly done already (see Part 1); finish what is left.
2. **Clean the app** so the hero runs without creatures and nothing looks broken.
3. **Spec and mock up the works, then stop for the founder's cold test.** Do not build the works in this prompt.

## Part 1: archive (done by Claude in the founder's session, 26 Nov 2026)

You are on `feat/the-works`, branched from `feat/creature-polish`. Read `archive/creatures/README.md` first.

**Already done. Don't redo it.**

- **Tags:** annotated tags `archive/creature-prototypes-v1`, `archive/creatures-cards`, `archive/creature-worlds` and `archive/creature-polish`. All creature branches are kept. The tags are not on GitHub yet: the founder pushes them from his own terminal.
- **Moved:**
  - `experiments/creatures/` to `archive/creatures/experiments/`
  - design docs 05–08 to `docs/archive/creatures/`
  - prompts 03–06 to `prompts/archive/`
  - 306 creature captures to `docs/archive/creatures/screens/`
  - the creature review scripts and `creature-stills.mjs` to `archive/creatures/scripts/`
- **Excluded:** `archive/**`, `docs/archive/**` and `prompts/archive/**` are in ESLint's `globalIgnores`. The workspace, Turbo and Prettier already cover only `apps/` and `packages/`.
- **Links:** the creature line in `docs/plans/01-mourad.com.md` points at the archive.

**Left for you, as the first steps of Part 2:**

1. **The v2 engine from prompt 06.** It is not in this folder (no `feat/creatures-v2` branch, no `packages/sim` or `packages/render`). Find where it was built: a worktree, another clone, or an unpushed branch. Then tag it `archive/creatures-v2` and bring `packages/render` (and `packages/sim`, if the robot will use it) onto this branch. If it can't be found, tell me before going on.
2. **`packages/creatures`** moves to `archive/creatures/packages/creatures` once the app no longer imports it.
3. **The stills** (`apps/mourad/public/creatures/`) move to `archive/creatures/stills/`.
4. **Remaining links:** `DESIGN.md`, `.impeccable/design.json` and the app's comments still describe the creatures and point at the old spec paths. Rewrite them as part of Part 2, since they describe code you are removing.

## Part 2: the app without creatures

- **Remove from the hero:** `CreatureSlots`, the creature stills, the canvases, the creature islands and their chunks, the text governor and letter springs (if only the creatures used them), and creature-only CSS and tokens.
- **Keep everything that is not creature-specific:**
  - the cards and their layout, including the 240 px band where the works will live
  - the grid border and its ripple
  - the light behind the cards (prompt 05)
  - the Stop motion control and its persisted state; Part 3 decides whether the works still need it
  - the performance and accessibility work
- **Until the works land:**
  - Each card's band shows the card's surface only. No placeholder illustration (`PRODUCT.md`: no placeholder illustrations, no fake UI).
  - Each card stays one link with an unchanged accessible name.
  - Check that the cards still read as complete, with no empty-looking hole. If they don't, shrink the band to what the layout needs until the works arrive, and say so.
- **Update the docs:**
  - `docs/plans/01-mourad.com.md` and `DESIGN.md`: the arm-card lines now describe the works (Part 3), and the creatures are archived.
  - `PRODUCT.md`: note that the creatures were tried and archived (date and reason, one line).
- **Gates for Part 2:**
  - typecheck, lint and build pass
  - JS before WebGL is no larger than before
  - screenshots at 1440, 1024, 768, 390 and 360 px
  - `web-design-guidelines` on the changed files

## Part 3: the works (spec and mockups only)

### The idea

The hero says "One team. Three ways to build." The bars of light already fall from the stems of the MOURAD letters. In each card, those same lines arrive and **build the arm's work**, in the same striation language. One system, three outputs, and nothing to decode: the card shows what the arm does.

| Arm | What the lines build | The cursor is | On hover |
| --- | --- | --- | --- |
| **Labs** (open-source work, design and product explorations, hardware experiments) | An experiment assembling itself: a circuit board whose traces route themselves and whose parts seat into place. Or a small device whose parts come together | A probe | Hovering a part lights it and labels it. The traces carry a pulse from the part under the cursor |
| **Studio** (client work: products, AI systems, internal systems) | A product being built: interface panels snapping into a layout, then an AI workflow running node to node | The user | The interface answers the cursor: buttons press, a panel opens, the workflow re-routes through the node you point at |
| **Robotics** (construction robotics for interior finishing) | An interior-finishing robot working a wall: the surface goes from rough to finished, line by line (plaster, then sanding or paint). Labelled **Concept** (`PRODUCT.md` rule) | Where it works next | It turns to the spot under the cursor and plans its arm there without colliding with the wall or itself. The finished strip grows where it has been |

### Rules for the spec

**Truthful:**
- No fake numbers, metrics, client names or product names, and nothing that imitates a real product's interface.
- The Studio interface is an abstract interface drawn in lines, clearly an illustration, not a screenshot. The Labs circuit is generic.
- The robot is a concept with no specs or claims.

**The lines:**
- Use the same bars, period and ink as the wordmark and the falling light.
- After the founder's prompt 05 note, the light must never be drawn over the cards' text or over the built work at rest. Decide where the lines enter the card, and how they turn into the object, so that both hold.

**Motion:**
- The work builds once, the first time the card is in view, and finishes within 5 s. Then it is still, apart from hover.
- If anything runs longer than 5 s on its own, the Stop motion control must cover it (2.2.2). If nothing does, decide whether the control is still needed and say why.
- Reduced motion: the finished work, drawn once, with the hover states as single-frame changes.

**Quality (the creatures' lessons):**
- Hard-surface objects modelled properly.
- Every motion driven by the system that owns it: assembly by a timeline with real dependencies, the robot by IK and planning with collision checks.
- No part ever passes through another; invariant-test the robot's planning.
- Judged from 60 fps video on real hardware, not stills or software rendering.

**Unchanged:**
- The card is one link; nothing in the band is focusable.
- Budgets from `PRODUCT.md`: LCP, JS before WebGL, no main-thread jank.
- Built with the engraving renderer that exists. Use `/impeccable shape` (pinned direction), `frontend-design`, `emil-design-eng`, `animate` and `choreograph`.

### Deliverables, then stop

1. **The spec:** `docs/design/mourad-com/` at the next free number, `NN-the-works.md`, with exact values.
2. **Mockups:**
   - **Stills of the three cards at rest,** at 1440 and 390 px.
   - **A storyboard per card** (key frames of the build and of one hover), drawn in the real engraving look. Render them with the existing engraving pass where you can, not as generic illustrations.
   - Save them to `docs/design/mourad-com/screens/the-works-*`.
3. **The 10-second cold test kit** for the founder to run with 3–5 people who match `PRODUCT.md`'s users and have never seen the site:
   - **Procedure:** show the hero at 1440 for 10 seconds, then hide it.
   - **Questions:**
     - "What does this company do?"
     - "What is each of the three parts for?"
     - "Which one would you click, and why?"
     - "Did anything look odd or confusing?"
   - **A one-page sheet to record the answers.**
   - **Pass criterion:** at least 4 of 5 people describe each arm correctly in their own words, and nobody describes anything as confusing or silly.

**Stop after these and report.** Building the works comes in the next prompt, after the founder's test.

## Report

Keep it short:

- what was archived and where, with the tags
- which branch `feat/the-works` came from, and why
- Part 2's gate results and screenshot paths
- the spec path, mockup paths and the test kit
- anything in this prompt you think is wrong, with evidence
