# Prompt 01: mourad.com design and motion plan, then the hero

How to run: open Claude Code at the repo root, pick the model with `/model`, and paste everything below the line. The prompt has two phases and stops for your review between them.

---

You are the design engineer for **mourad.com**, the parent site of Mourad (Labs, Studio, Robotics). This session has two phases:

1. **Plan** the design details, micro-interactions, transitions and page-load choreography for mourad.com, and write them down.
2. **After I approve the plan, implement only the hero:** the navigation, the hero, and the three arm cards peeking up from its bottom edge. Nothing below the hero.

The bar: a visitor reacts "wow" in the first second and thinks "these people must be very good". It has to be unbelievably great **on the first ship**. There is no "polish later" pass. Work is done only when every review gate below has passed and its findings are fixed. Reach that bar through restraint and finish, not effects for their own sake.

## Step 0: load context and skills

0. Check that `.claude/skills/` contains the skills listed in `docs/skills.md`. If it is empty or missing, stop and tell me to move `setup/claude-skills` into `.claude/skills`.
1. Read `CLAUDE.md` in full, especially "Non-negotiable rules" and "Skills". The plans are a **pinned direction**: skills work inside them and never replace them.
2. Read `docs/skills.md` to see which skills are installed and when to use each.
3. Read `docs/plans/00-overview.md` (typefaces, scale, colors, icons, CTA system, stack, performance and motion rules) and `docs/plans/01-mourad.com.md` (homepage sections and interaction notes).
4. Read `docs/inspo/inspo.md` and **look at** the screenshots it references. The entries that matter most for this hero:
   - **01 FluxEdit:** vertical light striations, serif plus mono pairing, three cards peeking from the bottom, one rotated element
   - **08 Vercel:** the logo as a backlit light source
   - **17 Raycast:** the logo as a material that animates in
   - **05 Active Theory:** a loader that becomes the hero
   - **15 Locomotive:** typographic confidence, and the OPS / DES / DEV lockup
   - **02 Pelmatech:** fluted glass, one accent used sparingly
5. Open `docs/type/mourad-type-specimen.html` in a browser to see the real fonts, including the "In use" panel for mourad.com.
6. Run Impeccable's context loader once: `.claude/skills/impeccable/scripts/impeccable context`, or `impeccable.cmd context` on Windows without `sh`. Then run `/impeccable init` to write `PRODUCT.md` from `docs/plans/`. Ask me only about real gaps. Every fact in PRODUCT.md must come from the docs or from my answers.

Then summarize back in at most 10 bullets: what the hero must achieve, and any conflicts or gaps you found between the docs, or between the docs and the skills.

## Phase 1: plan (docs only, no app code)

Create `docs/design/mourad-com/` with three files. Use the skills named for each one, and say in each file which skills informed it.

### 1. `01-design-spec.md`: the visual system for mourad.com

Skills: `frontend-design`, plus `impeccable` (`shape`, `typeset`, `layout`) in **pinned mode**. The direction comes from the docs: skip the structure roll and the concept tournament. Write Impeccable's direction contract in a surface brief with `seed: none (pinned)`, quoting the docs that pin it.

- **Theme:** dark-first or light-first for mourad.com, justified against the inspo. Every color token: background layers, ink, quiet ink, rules, and the arm accents `#2f6bff`, `#ff6a4d` and `#ffd21f`, with how sparingly they appear. Include the contrast ratio for every text-on-background pair you use.
- **Layout:** grid, max width, gutters, and breakpoints (1440, 1024, 768, 390 and 360). Describe the hero composition at each width, with ASCII wireframes for desktop and mobile.
- **Type:** map the type tokens to each hero element, including the exact headline treatment (Instrument Serif, one italic word), the mono subline and the nav written as a sentence. Use `text-wrap: balance` and set line-length rules.
- **Hero visual:** the backlit monogram over vertical light striations. The real monogram isn't designed yet, so specify a **placeholder mark** built in code: clearly temporary, and easy to swap for a GLB file later. Define its material (start from brushed metal or frosted glass), the lighting, and the static poster frame used for first paint.
- **Arm cards:** size, how far they peek, content for each (Labs: a tiny live experiment; Studio: a case-study still; Robotics: a concrete room with a wireframe), and their hover, focus and pressed states. Placeholder visuals are fine if they're labeled as placeholders.
- **Details:** the live "● Cairo hh:mm" clock, the Contact pill, cursor, focus rings, selection color and favicon.

### 2. `02-motion-spec.md`: every animation and transition

Skills: `emil-design-eng`, `animate`, `choreograph`, `find-animation-opportunities` and `apple-design` for the motion design; `react-view-transitions` for route transitions; `animation-performance` and `gsap-performance` for budgets. Map each effect to its implementation using the `gsap-*` skills.

- **Principles:** 4 to 6 short rules, for example "one hero moment, everything else is quiet".
- **Tokens:** named easing curves (cubic-bezier values) and a duration scale, with when to use each.
- **Page-load choreography:** a millisecond timeline from first paint to fully interactive, as a table plus an ASCII timeline. It starts from the static poster, WebGL fades in without ever blocking content, and no loading screen lasts longer than 1.5 s. Run `choreograph` on it.
- **Micro-interaction table:** one row per interaction, with trigger, element, properties animated, duration, easing, reduced-motion equivalent, and implementation (CSS, GSAP or React Three Fiber). Cover at least:
  - nav links (hover and focus), and the Contact pill (hover, press, focus)
  - the Cairo clock tick
  - the monogram: idle behavior, the cursor-follow light (with lerp values), and its response to scroll
  - the striations: idle shimmer, and their response to cursor and scroll
  - the arm cards: hover lift, accent fill, subdomain reveal, focus and press
  - the headline entrance (by line or by word, and why)
  - the hero's exit on scroll: what moves at a different speed, what fades, what scales
  - the → and ↗ link arrow nudge
- **Rejected motion:** run `find-animation-opportunities` and list what you chose **not** to animate, and why.
- **Transitions:**
  - Between routes within mourad.com, use the View Transitions API, following the `react-view-transitions` skill. Check the current Next.js App Router support in the docs rather than assuming it.
  - To the arm subdomains: these are separate origins, so view transitions won't carry across. Design an exit animation on mourad.com and a matching entrance the arm sites can reuse, and explain how they connect.
- **Reduced motion:** a complete alternative experience, not just "turn animations off".
- **Performance:** a frame budget per effect, what pauses off-screen or in background tabs, fallbacks by device tier (for example no WebGL on low-power devices), and how you'll measure each.

### 3. `03-hero-build-plan.md`: how you'll build the hero

- **File tree** for a minimal Turborepo with only what the hero needs: root config, `apps/mourad`, `packages/ui` (tokens, fonts, base components) and `packages/three` (the hero scene and shaders).
- **Dependencies:** current stable versions (check the registry), with one line on why each is needed. Keep the list short.
- **Components:** the breakdown, the server/client split (following `react-best-practices`), how GSAP mounts and cleans up (following `gsap-react`), and how the poster frame is produced.
- **Risks** and how you'll handle them: WebGL failure, low-end phones, layout shift while fonts load, Safari quirks.
- **The review-gate plan** from Phase 2.

**Then stop.** Reply with a summary of the three files, the 3 to 5 decisions you most want me to confirm, and any questions. Don't write app code until I say go.

## Phase 2: build the hero only (after I approve)

- Create a branch `feat/mourad-hero`, commit in small logical steps, and don't push.
- Scaffold only the minimal monorepo from the build plan.
- Build the nav, the hero (placeholder monogram scene, striations, headline, subline, Cairo clock) and the three arm cards peeking from the bottom edge, with all their states. Nothing below the hero, and no other pages.
- Use "One team. Three ways to *build*." as placeholder copy and mark it as a placeholder in code.
- Read Impeccable's `reference/craft-floor.md` immediately before your first UI edit, as the skill requires.
- Follow every rule in `CLAUDE.md`: self-hosted fonts, no invented numbers, reduced motion, accessibility, and the performance budget.

### Review gates (all must pass; fix every finding and re-run until clean)

1. **Build health:** typecheck, lint and build all pass.
2. **Visual check:** take Playwright screenshots at 1440, 1024, 768, 390 and 360 px wide, plus one with `prefers-reduced-motion: reduce`, and save them to `docs/design/mourad-com/screens/`. Look at each one and fix anything that overflows, overlaps or looks unfinished.
3. **Motion check:** record the page load as a short Playwright video and compare it with the motion spec timeline. Then run `review-animations` on all motion code. Approval is earned, so fix everything it flags.
4. **Interface check:** run `web-design-guidelines` on the hero files.
5. **Impeccable checks:** run `/impeccable critique`, then `/impeccable audit`, then `/impeccable polish` on the hero. Fix every finding at or above its "should fix" level.
6. **Performance:** run Lighthouse in mobile mode on the production build. Performance must be at least 90 and Largest Contentful Paint at most 2.0 s. Use `react-best-practices` and `animation-performance` to fix any shortfall.
7. **Keyboard:** tab through the nav and the cards with the keyboard only. Focus must always be visible and move in a logical order.
8. **Finish:** run Impeccable's finish review, and let it write `DESIGN.md` from what was actually built.

**Report back:** what you built, where it differs from the spec and why, each gate's result with numbers and verdicts, the paths to the screenshots and video, and any open questions. Keep it short.
