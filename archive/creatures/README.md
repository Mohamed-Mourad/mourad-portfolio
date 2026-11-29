# Archive: the creatures (Nov 2026)

From prompt 03 to prompt 06, each arm card on mourad.com carried a living creature, drawn in the MOURAD striation lines:

- **Labs:** an octopus
- **Studio:** a butterfly
- **Robotics:** a robot spider

They were first single cards, then small worlds, then a redo plan for a physics engine.

**Prompt 06 (the v2 engine) was planned but never built.** No commit in this repo has ever touched `packages/sim` or `packages/render` for it, and no branch, worktree or clone of it exists. There is no `archive/creatures-v2` tag. Its plan is `docs/archive/creatures/07-creatures-redo.md` and `08-creature-assets.md`; the prompt is in `prompts/archive/`.

**Stopped on 26 Nov 2026** (founder's decision). A creature as a metaphor for its arm was too indirect: most visitors would not get it, and some would make fun of it. A card that needs a caption to explain its picture fails the 10-second test in `PRODUCT.md`.

The quality problems were also traced to the root, in `docs/archive/creatures/07-creatures-redo.md`:

- no shared physical world
- scripted motion bypassing collision
- shader fakes
- review gates that checked parity with flawed prototypes

The cards' new idea is "the works": the lines from the MOURAD letters build each arm's work (prompt 07).

## Where everything is

| What | Where now |
| --- | --- |
| Prototype set 1 (single-file WebGL2) and set 2, "the worlds" | `archive/creatures/experiments/` (the old `experiments/creatures/`) |
| Design specs 05–08 (cards, worlds, the redo plan, assets) | `docs/archive/creatures/` |
| Prompts 03–06 | `prompts/archive/` |
| Review captures (306 files: refs, parity, text, edges, stop, founder notes 04–05) | `docs/archive/creatures/screens/` |
| Creature review scripts and the stills script | `archive/creatures/scripts/` (they import shared helpers such as `stepper.mjs` and `browser.mjs` from `scripts/review/`; fix those paths if you run them from here) |
| `packages/creatures` (the three creatures, the dev parity harness, the text governor `engine/text.ts` and the creature host `engine/host.ts`) | `archive/creatures/packages/creatures` (prompt 07) |
| The generic engine files `gl.ts`, `lines.ts`, `math.ts`, `types.ts` | Live in `packages/render` (`@mourad/render`), the engraving renderer; `types.ts` there keeps only the generic types. Its new `host.ts` (`Surface`) and `motion.ts` are written from the generic parts of the creature host |
| The stills (`apps/mourad/public/creatures/`) | `archive/creatures/stills/` |
| The app wiring (`CreatureSlots.tsx`, the per-letter name, the world and still markup and CSS) | Removed in prompt 07; restore from the tag `archive/creature-polish` |

## Tags (the full history, restorable)

| Tag | What it holds |
| --- | --- |
| `archive/creature-prototypes-v1` | The first three prototypes |
| `archive/creatures-cards` | `packages/creatures` in the cards (prompt 03), plus the world prototypes and prompt 04 |
| `archive/creature-worlds` | The worlds in the cards (prompt 04) |
| `archive/creature-polish` | The founder fixes (prompt 05), the redo plan 07, assets 08 and prompt 06 |

The branches `feat/creatures`, `feat/creature-worlds` and `feat/creature-polish` are kept too.

## Restoring

- **Everything as it was:** `git checkout archive/creature-polish` (or any tag above).
- **The creatures back in the current app:**
  1. Move `archive/creatures/packages/creatures` to `packages/creatures`, and put back its `src/engine/gl.ts`, `lines.ts`, `math.ts` and `types.ts` from `archive/creature-polish` (the copies in `packages/render` have been made generic).
  2. Move the stills back to `apps/mourad/public/creatures/`.
  3. Restore `CreatureSlots` and the band styles from `archive/creature-polish`.
- **One prototype to look at:** open `archive/creatures/experiments/worlds/<creature>/index.html` in a browser (no build step).

The archive is outside the pnpm workspace and ignored by ESLint, TypeScript and Turbo; nothing in `apps/` or `packages/` may import from it.
