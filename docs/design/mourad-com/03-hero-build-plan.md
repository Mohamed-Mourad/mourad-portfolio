# mourad.com — hero build plan

Status: **approved, revision 2** (22 Nov 2026). Read `01-design-spec.md` and `02-motion-spec.md` first.

**Revision 2.** The hero object is the wordmark, and the first-paint still is inline SVG and CSS. That removes the poster pipeline: no `public/hero/` images, no `render-poster.ts`, no `sharp`. It adds one generated file, `packages/ui/src/wordmark-path.ts` (the outlines of "Mourad" from Instrument Serif, produced once by `packages/ui/scripts/make-wordmark.mjs` with `fontkit` as a dev dependency). `Mark.tsx` and `Poster.tsx` are replaced by `Wordmark.tsx` and `Still.tsx`; the scene is one full-screen shader that takes the wordmark as a mask. Sections below that mention the poster or the mark are superseded by this note and by the final file tree in the Phase 2 report.

**Skills that informed this file:** `react-best-practices` (server and client split, deferred chunks, no per-frame state), `gsap-react` (`useGSAP`, scope, `contextSafe`, cleanup), `gsap-core` (`gsap.matchMedia()`), `gsap-scrolltrigger`, `gsap-performance`, `animation-performance`, `react-view-transitions` (what not to add yet), `impeccable` (context, detector, finish review), and the review-gate skills listed in section 6.

Scope: the nav, the hero, and the three arm cards. No other sections, pages or packages.

---

## 1. File tree

Only what the hero needs. `packages/content`, `packages/config` and the other three apps are not created.

```
mourad-portfolio/
├─ package.json                  workspace root: scripts, shared dev dependencies
├─ pnpm-workspace.yaml           apps/*, packages/*
├─ turbo.json                    build, dev, lint, typecheck
├─ tsconfig.base.json            strict TypeScript settings shared by all workspaces
├─ eslint.config.mjs             flat config, Next rules
├─ .prettierrc
├─ playwright.config.ts          for the review gates only
│
├─ apps/mourad/
│  ├─ package.json
│  ├─ next.config.ts             transpilePackages for @mourad/ui and @mourad/three
│  ├─ tsconfig.json
│  ├─ public/hero/               poster-{desktop,tablet,mobile}.{avif,webp}  (generated, committed)
│  └─ app/
│     ├─ layout.tsx              server. <html>, fonts, metadata, global CSS
│     ├─ page.tsx                server. Composes the hero. Nothing else
│     ├─ globals.css             imports tokens, base rules, ::selection, focus ring
│     ├─ icon.svg                placeholder favicon
│     └─ _hero/
│        ├─ Hero.tsx             server. Markup and order of everything below
│        ├─ Hero.module.css      layout, breakpoints, load keyframes
│        ├─ Nav.tsx              server. Wordmark, sentence nav, clock slot, Contact pill
│        ├─ Headline.tsx         server. Two line spans, the italic word. PLACEHOLDER copy
│        ├─ Poster.tsx           server. <picture> with the three crops
│        ├─ ArmCards.tsx         server. The three cards
│        ├─ ArmCard.tsx          server. One link, label row, shell, panel
│        ├─ arms.ts              the three arms: name, href, accent, descriptor
│        ├─ visuals/             LabsVisual.tsx, StudioVisual.tsx, RoboticsVisual.tsx  (placeholders, SVG)
│        ├─ CairoClock.tsx       client. The only code needed at first load
│        ├─ HeroStage.tsx        client. Chooses the device tier, lazy-loads the scene, crossfades
│        ├─ HeroMotion.tsx       client, lazy. GSAP, ScrollTrigger, Lenis, card signals, handoff
│        └─ signals.ts           a plain mutable object shared by DOM code and the scene
│
├─ packages/ui/
│  ├─ package.json               name: @mourad/ui
│  └─ src/
│     ├─ tokens.css              color, type, spacing, easing and duration custom properties
│     ├─ fonts/
│     │  ├─ index.ts             Geist, Geist Mono, Instrument Serif definitions
│     │  ├─ instrument-serif-latin-400-normal.woff2
│     │  ├─ instrument-serif-latin-400-italic.woff2
│     │  └─ OFL.txt
│     ├─ Pill.tsx + Pill.module.css        the ghost pill (Contact)
│     ├─ TextLink.tsx + TextLink.module.css
│     ├─ Wordmark.tsx                      placeholder wordmark and lockup matrix
│     └─ dev-sample.css                    the dotted outline and SAMPLE tag for placeholders, dev only
│
├─ packages/three/
│  ├─ package.json               name: @mourad/three
│  ├─ src/
│  │  ├─ HeroScene.tsx           the <Canvas>, frame loop control, context-loss handling
│  │  ├─ LightField.tsx          full-screen triangle with the striation shader
│  │  ├─ Mark.tsx                the placeholder slab. Geometry is a prop
│  │  ├─ useFrameMonitor.ts      measures frame time, steps the tier down
│  │  └─ shaders/
│  │     ├─ striations.glsl.ts   shared function used by both materials
│  │     ├─ field.frag.ts, field.vert.ts
│  │     └─ mark.frag.ts, mark.vert.ts
│  └─ scripts/render-poster.ts   captures the stills (section 4)
│
└─ docs/design/mourad-com/screens/   screenshots and the load video from the review gates
```

Shaders are TypeScript template strings, so no GLSL loader is needed. Styling is CSS Modules plus custom properties. There is no CSS framework: none is in the planned stack, and the hero has under 400 lines of CSS.

---

## 2. Dependencies

Versions are the current `latest` on the npm registry, checked on 22 Nov 2026. They will be checked again at install.

| Package | Version | Where | Why it is needed |
| --- | --- | --- | --- |
| `next` | 16.4.6 | apps/mourad | The framework. App Router, `next/font`, image handling |
| `react`, `react-dom` | 19.3.1 | apps/mourad | Required by Next. 19.3 also has `<ViewTransition>` for later pages |
| `geist` | 1.9.2 | packages/ui | Geist Sans and Geist Mono, self-hosted through `next/font` |
| `three` | 0.187.0 | packages/three | WebGL renderer for the scene |
| `@react-three/fiber` | 9.8.2 | packages/three | React renderer for three. Its peer range is React 19 below 19.4, which 19.3.1 satisfies |
| `gsap` | 3.15.1 | apps/mourad | The scroll-linked exit (ScrollTrigger), tweens on scene values, CustomEase for the easing tokens. All plugins are in this one package |
| `@gsap/react` | 2.1.2 | apps/mourad | `useGSAP`, for scoped setup and automatic cleanup |
| `lenis` | 1.3.27 | apps/mourad | Smooth scrolling for the scrubbed exit, as the planned stack specifies |
| `typescript` | 7.0.2 (see the note) | root | Type checking |
| `turbo` | 2.11.13 | root | Task runner for the monorepo |
| `eslint`, `eslint-config-next` | 10.15.0, 16.4.6 | root | The lint gate |
| `prettier` | 3.10.1 | root | Formatting |
| `@types/react`, `@types/three`, `@types/node` | 19.3.0, 0.187.0, latest | dev | Types |
| `@playwright/test` | 1.65.1 | root, dev | Screenshots, the load video, the keyboard check, the poster capture |
| `sharp` | 0.35.5 | packages/three, dev | Encodes the posters to AVIF and WebP |
| `lighthouse` | 13.6.0 | run with `pnpm dlx` | The performance gate. Not installed into the repo |

**Font files.** The two Instrument Serif files are copied once from `@fontsource/instrument-serif` 5.3.0 into `packages/ui/src/fonts/` with their OFL license, and loaded with `next/font/local`. That package is not kept as a dependency. This follows rule 2 in `CLAUDE.md`.

**Deliberately not installed yet**

- `@react-three/drei` (10.7.9). It is in the planned stack, but the hero needs nothing from it today. It gets added the day the monogram arrives as a GLB file and `useGLTF` is needed.
- `@phosphor-icons/react`. The hero has no icons. Arrows are typed characters and the dots are CSS.
- Any post-processing library. The grain is three lines in the fragment shader.

**Note on TypeScript.** The registry's latest is 7.0.2. `typescript-eslint` 8.73.0 declares support only below TypeScript 6.1. If the lint gate fails on that at install, TypeScript is pinned to the newest 6.0.x and this file is updated. This will be checked, not assumed.

**Package manager.** pnpm 10.24.0 is what is installed on this machine, and it is what gets recorded in `packageManager`. Node is 25.2.1; Next requires 20.9 or later.

---

## 3. Components

### Server and client split

Everything is a server component unless it needs the browser. The server HTML and CSS alone produce the complete first paint.

| Component | Runs on | Ships JavaScript | Notes |
| --- | --- | --- | --- |
| `layout`, `page`, `Hero`, `Nav`, `Headline`, `Poster`, `ArmCards`, `ArmCard`, card visuals (static parts), `Wordmark`, `Pill`, `TextLink` | Server | None | All links are real anchors. Hover, focus and press states are CSS |
| `CairoClock` | Client | A few hundred bytes | Plus a tiny inline script that writes the time before first paint, so there is no flash and no hydration mismatch |
| `HeroStage` | Client | Small | Decides the tier, then calls `import()` for the scene at idle |
| `HeroScene` and everything in `packages/three` | Client, lazy, never server-rendered | The WebGL chunk | Loaded with `next/dynamic` and `ssr: false`, only on tiers 1 and 2 |
| `HeroMotion` | Client, lazy | The motion chunk | Loaded at idle. Under reduced motion it loads only the small handoff reset and no GSAP |
| `LabsVisual` (the interactive part) | Client, lazy | Tiny | Starts on first hover of the Labs card |

Rules applied from `react-best-practices`:

- **Heavy code is loaded dynamically** and after hydration, so it is not in the first-load bundle.
- **No barrel files.** Imports go to the file, for example `@mourad/ui/src/Pill`.
- **Values that change every frame live outside React.** The pointer position, scroll progress and hover tint are fields on `signals.ts`, a plain object. DOM handlers write to it, and the scene reads it inside `useFrame`. No `useState`, no context, no re-render.
- **Nothing serializable but large crosses the server and client boundary.** The client components take no props beyond strings.

### How GSAP mounts and cleans up

Following `gsap-react`:

```tsx
"use client";
gsap.registerPlugin(useGSAP, ScrollTrigger, CustomEase);   // once, at module scope

export function HeroMotion({ heroId }: { heroId: string }) {
  const scope = useRef<HTMLElement | null>(null);

  useGSAP((_, contextSafe) => {
    const mm = gsap.matchMedia();                          // no gsap.context() nested inside
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // Lenis on GSAP's ticker: one rAF loop for the page
      // the scrubbed exit timeline (ease: "none")
      // card enter and leave handlers, wrapped in contextSafe, writing to signals
      return () => { /* remove listeners, lenis.destroy(), remove the ticker callback */ };
    });
    return () => mm.revert();
  }, { scope });
  return null;
}
```

- `useGSAP` reverts every tween and ScrollTrigger on unmount.
- `gsap.matchMedia()` reverts them if the visitor turns on reduced motion while the page is open.
- Handlers that create tweens after setup are wrapped in `contextSafe`, and their listeners are removed in the cleanup.
- No GSAP call runs during server rendering. The module is only ever imported on the client.
- Selectors are never used without the scope.

### How the poster is produced

1. `packages/three/scripts/render-poster.ts` starts the app locally and opens it with Playwright.
2. Before the page loads, the script sets a capture flag with `page.addInitScript`. The flag is not a route or a query parameter, so no extra page exists and nothing ships for it. With the flag set, `HeroStage` freezes time at 0, centers the pointer light, turns grain off, and marks the canvas as ready.
3. The script hides the DOM layer with injected CSS and screenshots the canvas at 1440×900, 1024×1100 and 390×844 at 2x.
4. `sharp` encodes each to AVIF and WebP into `apps/mourad/public/hero/`. The files are committed.
5. The script fails if a file exceeds its byte target (60 KB desktop, 35 KB mobile) and prints the sizes.

It is rerun whenever the shader or the mark changes. Each poster's alt text is empty, because the image is decorative and the mark is a placeholder.

---

## 4. Risks

| Risk | What happens | How it is handled |
| --- | --- | --- |
| WebGL is unavailable, blocked, or the context is lost | No live scene | The poster is the finished hero. `HeroStage` checks for a context before importing anything. `webglcontextlost` fades the canvas out and leaves the poster |
| Low-end phones | Dropped frames, heat, battery | Tier 1 runs at device pixel ratio 1 with a cheaper shader. The frame monitor steps down to the poster. `Save-Data` and low memory skip WebGL entirely |
| Layout shift while fonts load | Headline reflows, CLS above 0 | `next/font` with metric-matched fallbacks, a measured `size-adjust` for Instrument Serif, both serif files preloaded. The clock's width is reserved. The poster and canvas are absolutely positioned and cannot shift anything. Target: CLS of 0 |
| The poster and the live scene do not match | A visible jump at the crossfade | The poster is captured from the real shader at the same sizes. The crossfade is checked frame by frame in the load video |
| The poster is too large and delays LCP | LCP above 2.0 s on 4G | Byte targets enforced by the script. `fetchpriority="high"` on the matching crop. The headline is text and paints at first frame either way |
| Safari: `100vh` and browser chrome | Cards cut off | `svh` units with a 640 px floor |
| Safari: WebGL context limits and Low Power Mode | Context loss; 30 fps cap | Context-loss handling above. The frame monitor measures time, so a steady 30 fps is not treated as a failure |
| Safari: AVIF before 16.4, `text-wrap: balance` before 17.5 | Missing image; unbalanced wrap | WebP fallback in `<picture>`. Balance is progressive and the authored line break already carries the headline |
| R3F inside the Next App Router | Renderer and React version mismatch | `@react-three/fiber` 9 targets React 19. The scene is client-only and never server-rendered. Verified at scaffold with a one-triangle smoke test before any shader work |
| TypeScript 7 and the lint toolchain | Lint gate cannot run | Pin TypeScript 6.0.x if needed (section 2) |
| Headless capture renders differently from a real GPU | A poster that is slightly off | Compare the poster to a headed screenshot once. Capture headed if they differ |
| The subdomains do not exist yet | Card links lead nowhere | Expected. The links are correct for launch, and the handoff's exit side is built and tested against a local stand-in page |
| Lenis and ScrollTrigger disagree after a resize | The exit ends at the wrong point | The end is a function, and `ScrollTrigger.refresh()` runs after fonts load and on resize |
| Scope creep | Sections or pages nobody asked for | Rule 7 in `CLAUDE.md`. `page.tsx` renders the hero and nothing else. `/contact` is linked, not built |

---

## 5. Order of work in Phase 2

Branch `feat/mourad-hero`. Small commits. No push.

1. Workspace scaffold: root config, `apps/mourad` with an empty page, `packages/ui`, `packages/three`. Typecheck, lint and build pass on the empty app.
2. Tokens and fonts in `packages/ui`.
3. Read Impeccable's `reference/craft-floor.md`. Then the static hero: nav, headline, subline, cards with all CSS states, at all five widths, with a temporary CSS glow where the poster will be.
4. The Cairo clock.
5. The scene in `packages/three`: field shader, mark, pointer light, frame monitor, tiers.
6. The poster script, the posters, the crossfade.
7. The load entrance in CSS.
8. `HeroMotion`: Lenis, the scrubbed exit, the lamp tint on card hover, the handoff exit.
9. Reduced-motion pass across everything.
10. The review gates, in order, fixing as they report.

---

## 6. Review-gate plan

All eight must pass. Every finding is fixed and the gate is rerun until it is clean.

| # | Gate | How it is run | Passes when |
| --- | --- | --- | --- |
| 1 | Build health | `pnpm typecheck`, `pnpm lint`, `pnpm build` through Turbo | All three exit 0 with no warnings left unexplained |
| 2 | Visual check | Playwright screenshots at 1440, 1024, 768, 390 and 360 wide, plus one at 1440 with reduced motion, taken after the entrance has settled. Saved to `docs/design/mourad-com/screens/`. Each one is opened and inspected | Nothing overflows, overlaps or looks unfinished. The field cap holds under the headline and subline when sampled |
| 3 | Motion check | A Playwright video of the page load, compared against the timeline in the motion spec frame by frame. Then `review-animations` on every file with motion | The timings match within one frame. `review-animations` approves with nothing flagged |
| 4 | Interface check | `web-design-guidelines` on the hero files | No open findings |
| 5 | Impeccable checks | `/impeccable critique`, then `audit`, then `polish`, plus `impeccable detect --json` once on the changed files | Every finding at or above "should fix" is fixed |
| 6 | Performance | Lighthouse, mobile preset, on `next start` of the production build, three runs, median reported. First-load JavaScript read from the build output | Performance at least 90. LCP at most 2.0 s. First-load JavaScript under 200 KB. CLS 0 |
| 7 | Keyboard | A Playwright script tabs through the page and records the focused element and a screenshot at each stop | Order is skip link, wordmark, Labs, Studio, Robotics, About, Contact, then the three cards. The ring is visible at every stop. Nothing is skipped or trapped |
| 8 | Finish | Impeccable's finish review with a fresh reviewer, then the documenter | The reviewer's disposition is "ship". `DESIGN.md` and `.impeccable/design.json` are written from what was built |

Reported honestly: anything that could not be verified on this machine (most importantly, behavior on a real mid-range phone) is listed as not verified, with what it would take to check.

The report back will cover what was built, where it differs from these specs and why, each gate's numbers and verdict, the paths to the screenshots and video, and open questions.
