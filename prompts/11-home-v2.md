# Prompt 11 · Home v2: News, How we work, A line from the founder

You are picking up mourad.com in a fresh session. Read this brief in full before touching anything.

**The job, in one line:** rebuild everything below the three arm cards as three sections, then **stop and show the founder**:
- **News:** the latest work from all three arms
- **How we work:** an illustration of how the arms relate
- **A line from the founder:** one sentence of vision, signed

News is filled with **preview placeholders**, so the founder can judge the design before anything real is wired in.

The repo is `D:\Work\morad-portfolio` (Turborepo, pnpm, Next.js App Router). The founder is Mohamed Mourad (Mado).

---

## 0. Why this prompt exists

The hero is excellent. Everything below it in v1 was not. The founder's verdict was that it looked like the work of someone just starting web development. He was right; spec 16, section 0 lists why. In short:
- The page showed no work.
- It drew the three arms as a broken node-and-arrow chart.
- It left half of every screen empty.
- The hero's material disappeared after the cards.
- It repeated itself on `/about`.
- Every review gate passed it anyway, because the gates measured compliance, not quality.

**The founder set the new structure himself:** Hero → News → How we work → A line from the founder → Footer. **News and How we work** are where he expects real creativity, and spec 16 gives a concrete concept for each. Execute them to the hero's standard, The founder's line is the opposite: one sentence, perfectly set, and nothing else.

**The bar:** a visitor should think "these people are the best" within ten seconds.

---

## 1. How to work

1. **Read, in this order:**
   1. this brief
   2. `docs/design/mourad-com/16-home-v2.md` (**the spec; follow it**)
   3. `CLAUDE.md` (rule 1 and the skills table changed on 3 Dec 2026)
   4. `PRODUCT.md`
   5. `DESIGN.md`
   6. `docs/plans/01-mourad.com.md`
   7. `docs/design/mourad-com/09`, `10`, `11` and `12`
   8. `docs/inspo/inspo.md` and the screenshots named in spec 16, section 7

   Then read the built code:
   - `apps/mourad/app/page.tsx`, `_sections/` and `_site/`
   - `packages/ui`, `packages/render` and `packages/content`
   - `scripts/works/stills.mjs`
2. **Precedence when sources disagree:**
   1. this brief
   2. spec 16
   3. the founder's decisions recorded in `PRODUCT.md`
   4. the built code
   5. `DESIGN.md`
   6. other specs
   7. `docs/plans/`

   Rules that spec 16 revokes are gone: The One Left Edge Rule; "no rules, no boxes, no cards"; "one hairline per page"; light only in the hero and footer.
3. **Branch:** create `feat/home-v2` from `main`. Commit in small logical steps with plain messages.
   - **Never add a `Co-Authored-By:` trailer, a `Claude-Session:` line or any other attribution to a commit.** `includeCoAuthoredBy` is already `false` in `.claude/settings.json`; keep it that way.
   - Don't push.
4. **The name is Mourad.** The founder confirmed the rename on 3 Dec 2026.
5. **Leave alone:** `archive/`, `docs/archive/` and `prompts/archive/`, the hero, the arm cards, the works and the footer.
6. **Don't ask the founder anything before the stop point** (section 6) unless you are completely blocked.

---

## 2. Skills: install, vet, then use

Install the new skills following the policy in `docs/skills.md`:
- copy from the publisher's own repository
- **read every SKILL.md and every script before committing**
- check for hidden instructions or unexpected network calls
- pin the commit hash in `docs/skills.md` and add a table row

Commit the skills on their own. If a repository is missing or differs from what is described here, **stop and tell the founder**. Don't substitute another skill.

| Skill | Source | Install into | Use it for |
| --- | --- | --- | --- |
| `diagram-design` | `github.com/cathrynlavery/diagram-design` (folder `skills/diagram-design`) | `.claude/skills/diagram-design` | The **information layer** of How we work (labels, hierarchy, layout) and its taste gate. Any future diagram |
| `hairline-create`, `hairline-adopt` | `github.com/lucasmarkes/hairline` (runtime package `@lucasmarkes/hairline`) | `.claude/skills/hairline-create`, `.claude/skills/hairline-adopt` | The **How we work scene**: platforms, conveyors, the return line and the arm objects. Use `hairline-adopt` to rebuild objects from the works scenes' shapes |
| `hairline-ui`, `hairline-charts` | `github.com/Sma-Das/skills` (only these two; **not** `hairline-stack` or `hairline-motion`) | `.claude/skills/hairline-ui`, `.claude/skills/hairline-charts` | Any data chart. (News's ruler is built; see spec 16, section 4.1.) Take the design and construction rules, not the Go plus Svelte stack |

**How they fit this repo:**
- **`diagram-design`:** run its onboarding once against `DESIGN.md`:
  - Wall Black and Shell Black grounds
  - Lamp Paper lines
  - Geist Mono labels and Instrument Serif names
  - the accents, on purpose only

  Save the profile in the repo. Use it to design and run its taste gate, then port to React.
- **`hairline-create`:** the figure must **export its ports** (the edges where conveyors and lines start and end), so labels and tests use real positions. It must also keep the site's motion rules:
  - one cycle on first view, then still, never looping
  - hover lights paths, with light only
  - pauses off screen and in hidden tabs
  - joins `@mourad/render/motion` (Stop motion)
  - under reduced motion, a static SVG with no runtime loaded
  - loads after interaction-idle

  Measure the runtime's cost. The 200 KB JS budget before WebGL must hold.
- **The skills' default skins never ship.** No light paper, no rust, no DM Sans.

**The other skills,** used as before:
- `impeccable` (`shape`, `layout`, `typeset`, then `critique`, `audit`, `polish`), with `seed: none (pinned)`
- `frontend-design`
- `emil-design-eng`, `animate` and `choreograph` for the new motions
- `react-best-practices` and `animation-performance`
- `web-design-guidelines` and `review-animations` as gates

---

## 3. What to build (phase A: everything the founder will review)

Build in the real app, so what he reviews is what ships once real content replaces the placeholders.

1. **Docs first,** committed on their own:
   - Mark `10-home-below-the-cards.md` sections 1–4 and `12-about.md` sections 2–4 "Superseded by 16 (4 Dec 2026)".
   - Update `PRODUCT.md`: the new page structure, the preview-placeholder decision, and the revoked rules. Note that the team section was considered and dropped (4 Dec 2026).
   - Add one line to `docs/plans/00-overview.md`'s content rules pointing to the preview-placeholder exception.
2. **Placeholder system** (spec 16, section 2):
   - the switch and the production guard, with tests
   - `packages/content/placeholders/news.ts` with **exactly the spec's table**
   - the `news()` query
   - `PlaceholderPlate`
   - `data-placeholder` everywhere it applies, counted by the badge
   - the flag documented in `.env.example`
3. **The engraving pipeline** (spec 16, section 3):
   - `scripts/engrave/engrave.mjs`, reusing the works stills harness and `@mourad/render`'s lines pass
   - one shared `EngravedImage` component that develops on attention
   - test it on a capture of the built hero, and show that test to the founder
4. **Layout primitives** (spec 16, section 1): the grid inside the existing measure, the rhythm, the section band and the section header.
5. **Remove from the home page:** `Statement`, `ArmsDiagram`, `Latest` and `FounderNote`.
   - `FounderNote` (the long version) moves to `/about` in phase B.
   - Delete `ArmsDiagram` and `diagram.module.css` once nothing imports them.
   - Keep the content plumbing.
6. **News is built** (4 Dec 2026, branch `feat/home-v2`): the index with its bento preview, the ruler and the arm filter, as spec 16, section 4.1 describes. Don't rebuild it; read `apps/mourad/app/_news/` and keep to its patterns (`Section`, `PlaceholderPlate`, the `data-on` preview, the motion-off rules).
7. **How we work is built** (4 Dec 2026): three Hairline figures to choose from (`?how=`), the key linked to the figure, and how a Studio commission works (`diagram-design` Steps), as spec 16, section 4.2 describes. Read `apps/mourad/app/_how/` and `packages/figures/`; once the founder picks a figure, remove the other two and the `?how=` switch.
8. **A line from the founder** (spec 16, section 4.3): the sentence, the signature with the Cairo clock, and the taller band. Use copy option 1 and keep the other two ready to swap.
9. **Responsive:** design each section at 1440, 1024, 768 and 390. Phone layouts are designed, not shrunk.
10. **Accessibility:**
    - one `h2` per section
    - visible focus and 44 px targets
    - the filter uses `aria-pressed`
    - illustrations are `aria-hidden`, with the same information as text
    - every new motion has a reduced-motion still and joins Stop motion

`/about` (spec 16, section 8) is **phase B**. Don't start it before the founder reviews phase A.

---

## 4. Illustration, diagram and chart checks (a hard gate)

Spec 16, section 5 has ten checks. Everything drawn must pass all ten. Two are automated:
- **A Playwright test** checks that every conveyor and return line ends within 0.5 px of its port or element boundary, at 1440, 1024 and 390. The test fails the build on a miss.
- **A Playwright test** saves 2× crops of How we work and the News ruler at 1440 and 390 into `docs/design/mourad-com/screens/v2/`.

**Explicitly not allowed** (these are the v1 failures):
- a node-and-arrow flowchart in place of the illustration
- 6 px dots standing in for nodes
- hand-typed endpoint coordinates
- captions split onto two lines
- labels aligned inconsistently
- arrowheads or lines too faint to see at 1×
- any composition that leaves half of the measure empty

---

## 5. Review before the founder sees it

Run these on phase A, fix what they find, then run them again:
1. **The shelf test** (spec 16, section 7). Make side-by-side images for each section. Write an honest verdict for each in `docs/design/mourad-com/review-home-v2.md`. If a section would look out of place on the reference site, say what is weaker, fix it and capture again. **This gate matters most.**
2. **The checks in section 4.**
3. **`/impeccable critique`** on each section, with screenshots attached.
4. **`web-design-guidelines`** and **`review-animations`** on the new code.
5. **Performance:** LCP and the JS budget on `/`, measured, with the Hairline runtime included.

---

## 6. Stop point: show the founder

When phase A passes section 5, stop. Send the founder one message containing:
- **How to see it:** add `MOURAD_PREVIEW_PLACEHOLDERS=1` to `apps/mourad/.env.local`, run `pnpm dev`, and open `http://localhost:3000`.
- **The captures,** with their paths:
  - the full page at 1440 and 390
  - each section at 1440, and the founder's line with each of the three drafts
  - the engraving test on the hero capture
  - How we work at 2×, desktop and phone
  - the shelf-test side-by-sides
- **What you are least sure of,** honestly, in at most five bullets.
- **The decisions only he can make:**
  - **News:** where "See all work" points.
  - **Labs:** whether DesignSpec, leakproof and walkforward-trader move under Labs.
  - **Studio:** which work can be cleared to show.
  - **The founder's line:** which of the three drafts, or his own words.
  - **Copy:** the section titles and lines.

Then wait. **Don't start phase B, rewrite `DESIGN.md` or run `/impeccable polish` before he answers.**

---

## 7. Phase B (only after the founder approves phase A)

1. Apply his feedback.
2. Build `/about` per spec 16, section 8, including the long founder note.
3. Run every gate in `CLAUDE.md`'s table again, including `/impeccable audit` and `polish`.
4. Run Impeccable's finish review to rewrite `DESIGN.md` from what was built. Record the revoked rules and the new ones: Use the Measure, The Section Band, Hairline Rules Allowed, Engrave Then Develop, Preview Placeholders.
5. Confirm a production build with the flag off shows **no placeholder anywhere**: sections with no real content are hidden. Run `next build` with the flag on and `VERCEL_ENV=production`, and confirm it fails.
