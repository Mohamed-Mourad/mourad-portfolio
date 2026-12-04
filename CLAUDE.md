# Mourad — websites monorepo

Mourad is a parent company with two arms, Labs and Studio. Robotics became part of Labs on 4 Dec 2026 (founder): Labs already does hardware, and the first robotics project is months away. `robotics.mourad.com` stays reserved for when it needs a site of its own. This repo will hold these websites:

| Site | App folder (planned) | One job |
| --- | --- | --- |
| mourad.com | `apps/mourad` | Prove the team is serious and route visitors to an arm |
| labs.mourad.com | `apps/labs` | Open-source work, design and product explorations, hardware experiments |
| studio.mourad.com | `apps/studio` | Win client work |
| robotics.mourad.com | `apps/robotics` | Reserved, not built. Robotics is part of Labs for now (founder, 4 Dec 2026) |

## Read before designing or building

- `docs/plans/00-overview.md` covers the shared design system: typefaces, type scale, colors, icons, CTA system, tech stack, performance and motion rules, content rules.
- `docs/plans/01-mourad.com.md` through `04-robotics.mourad.com.md` are the per-site plans: pages, sections in order, and CTAs.
- `docs/inspo/inspo.md` is the inspiration board, with screenshots in `docs/inspo/screenshots/`. Entries 01 (FluxEdit) and 02 (Pelmatech) are the founder's primary hero references.
- `docs/type/mourad-type-specimen.html` is a live specimen of every chosen typeface. Open it in a browser.
- `docs/design/mourad-com/16-home-v2.md` is the current spec for everything below the arm cards (News, How we work, a line from the founder). It supersedes `10` sections 1–4 and parts of `12`.

## Stack (planned)

- Turborepo, pnpm workspaces, TypeScript everywhere.
- Next.js App Router for each app. Shared packages: `packages/ui` (tokens and components), `packages/three` (React Three Fiber scenes and shaders), `packages/content` (MDX and schemas), `packages/config`.
- Motion: CSS for simple state changes, GSAP for timelines, Lenis for smooth scroll, React Three Fiber plus drei for WebGL.
- Hosting on Vercel, with one project per subdomain.
- Check the current stable version of every dependency when installing. Don't assume versions from memory.

## Non-negotiable rules

1. **No fake numbers.** Every stat, count, date or claim on a page must be real. Use clearly marked placeholder copy rather than plausible-looking invented figures: a `{/* PLACEHOLDER */}` comment in the code, plus a `data-placeholder="<short label>"` attribute on the element. Never outline or tag placeholders on the page itself. In development only, a small fixed badge (`PlaceholderBadge`) reads "Placeholder copy · N items" and lists them when opened. Never draw placeholder illustrations or fake UI: leave the slot empty or fill it with the site's own material.
   - **Preview placeholders (founder decision, 3 Dec 2026).** So the founder can judge layouts before real work is wired in, preview builds (`MOURAD_PREVIEW_PLACEHOLDERS=1`: `pnpm dev` and Vercel previews) may fill News with placeholders from `packages/content/placeholders/`. Their media is `PlaceholderPlate`, the site's own material with a one-line brief, never fake UI. A production build with the flag set must fail, and a placeholder item reaching a production render must throw. See `docs/design/mourad-com/16-home-v2.md`, section 2.
2. **Fonts are self-hosted.** Use the `geist` npm package for Geist, Geist Mono and Geist Pixel, and `next/font/local` or Fontsource for Instrument Serif, Archivo and Alexandria. No Google Fonts CDN at runtime. Each app loads only the fonts it uses.
3. **Performance budget.** LCP under 2.0 s on a mid-range phone over 4G, and under 200 KB of JS before WebGL. The first paint is static HTML and CSS with a still of the hero, and WebGL enhances after.
4. **Motion is accessible.** Every animation has a `prefers-reduced-motion` equivalent. Nothing loops forever without a pause when off-screen, and no loading screen lasts longer than 1.5 s.
5. **Accessibility.** Color contrast meets WCAG AA, focus is always visible, tap targets are at least 44 px, and icon-only buttons have `aria-label`s.
6. **CTA labels** follow `docs/plans/00-overview.md`: verb plus object, never "Learn more".
7. **Stay in scope.** Build only what the current task asks for. Don't scaffold pages or sections that weren't requested.

## Skills (in `.claude/skills/`, see `docs/skills.md`)

The plans in `docs/plans/` and the specs in `docs/design/` are a **pinned direction**. Every skill works inside them and never replaces them. When a skill's default taste conflicts with these docs, the docs win. For Impeccable, treat the direction as pinned whole: skip the structure roll and concept tournament, and record `seed: none (pinned)` in any direction contract.

| Stage | Use |
| --- | --- |
| Product context | `/impeccable init` to write PRODUCT.md from `docs/plans/`. Ask the founder only about real gaps |
| Visual and layout decisions | `frontend-design` and `impeccable` (`shape`, `typeset`, `layout`) |
| Diagrams, charts and line figures | `diagram-design` for every diagram; `hairline-charts` (with `hairline-ui`) for data charts; `hairline-create` / `hairline-adopt` for isometric line figures. Each works inside the pinned tokens, and every result must pass the checks in `docs/design/mourad-com/16-home-v2.md`, section 5 |
| Motion design | `emil-design-eng`, `animate`, `choreograph`, `find-animation-opportunities`, `apple-design` |
| Motion implementation | `gsap-*` skills (always `useGSAP` with cleanup in React), `react-view-transitions` for route transitions |
| Performance | `animation-performance`, `gsap-performance`, `react-best-practices` |
| Review gates (all must pass before work is called done) | `review-animations`, `web-design-guidelines`, and `/impeccable critique`, `audit` and `polish` |
| Finish | Impeccable's finish review writes DESIGN.md from what was built |

The bar is "unbelievably great on the first ship". Work isn't finished until the review gates have run and their findings are fixed. There is no "polish later" pass.

## Working conventions

- Work on a feature branch, commit in small logical steps, and don't push unless asked.
- Design and motion decisions are written down in `docs/design/` before they are built.
- When something in the plans is ambiguous, ask rather than guess.
