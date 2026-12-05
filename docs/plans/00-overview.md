# Mourad websites: four site plans

> **Decision, 4 Dec 2026 (founder): Robotics is part of Labs.** Labs already does hardware, and the first robotics project starts in months. Mourad has two arms, Labs and Studio; `robotics.mourad.com` stays reserved. Where this file says three arms or Robotics, read Labs.

As of 22 Nov 2026. Exported from the "Mourad websites — four site plans" doc.

Four sites, one brand: **mourad.com** proves who we are, then sends each visitor to the arm that fits them. Each arm site does one job and has one primary action. The per-site plans are in the other files in this folder.

## How the four sites fit together

| Site | Its one job | Main audience | Primary action | Proof it leads with |
| --- | --- | --- | --- | --- |
| mourad.com | Make people think "these people are serious" and route them | Partners, senior hires, large clients, investors | Click into an arm | The three arms working together, plus the latest from each |
| labs.mourad.com | Show range and depth through things we actually built | Developers, designers, possible co-founders and hires | Explore a live experiment or repo | Dated build log, working demos, open-source repos |
| studio.mourad.com | Win client work and filter for good clients | Founders, enterprises in Egypt and the Gulf, international startups | Send a project brief | Case studies with real outcomes, client logos when permitted |
| robotics.mourad.com | Make a pre-product vision feel credible | Contractors and developers (pilot sites), robotics engineers, investors | Apply as a pilot site, or join the team | Honest progress log, prototype footage when it exists |

The homepage at mourad.com is the only page that has to impress everyone. Each arm site can be more opinionated because it serves one audience.

## Shared foundation

All four sites use one design system and one codebase, so the brand stays consistent and building arm number four costs a fraction of building arm number one.

**Brand system**

- **One mark:** the Mourad monogram, built as both a flat logo and a 3D object (it is the hero on mourad.com, following Vercel, Raycast and Active Theory in the inspo board).
- **Lockup:** a small LABS / STUDIO / ROBOTICS matrix next to the wordmark (from Locomotive's OPS / DES / DEV box). Each arm site highlights its own cell.
- **Typography:** one editorial serif for statements, one monospace for labels and data, one grotesk for UI. The picks are in Typefaces below.
- **Color:** one shared neutral pair (near-black and warm paper), plus one accent per arm. The parent site uses all three accents together and only there.

| Site | Accent (starting point) | Signature material / texture | Inspo source |
| --- | --- | --- | --- |
| mourad.com | All three accents, used sparingly | Backlit monogram, vertical light striations | FluxEdit, Vercel |
| Labs | Electric blue | Live code, line art, wireframes | Ink & Switch, Teenage Engineering |
| Studio | Warm coral / peach | Glass, rendered 3D scenes, dithered shaders | basement, Unseen, Pelmatech |
| Robotics | Hi-vis yellow on concrete grey | Raw concrete, plaster, fluted glass that reads as stud walls | Bedrock, Immersive Garden, Pelmatech |

Starting accent values used in the type specimen: Labs `#2f6bff`, Studio `#ff6a4d`, Robotics `#ffd21f`. Neutrals: near-black `#0c0c0d` / `#121212`, paper `#f4f4f1` / `#ecebe6`.

**Tech stack**

- **Monorepo:** Turborepo with four Next.js (App Router) apps and shared packages: `ui` (design tokens and components), `three` (React Three Fiber scenes and shaders), `content` (MDX and schemas), `config`.
- **Hosting:** Vercel, one project per subdomain, all on the same team. Preview deploys for every branch.
- **Content:** MDX in the repo for now. Move to a headless CMS (Sanity or Payload) only when someone non-technical needs to edit.
- **Motion:** Lenis for smooth scroll, GSAP for timelines, React Three Fiber plus drei for WebGL.
- **Forms and email:** a Next.js route handler plus Resend, with Cal.com for booking calls.
- **Analytics:** Vercel Web Analytics or Plausible. No cookie banner needed if you stay cookieless.

**Performance and motion rules (every site)**

- The first paint is static HTML and CSS with a still frame of the hero. WebGL loads after, then fades in.
- Budgets: Largest Contentful Paint under 2.0 s on a mid-range phone over 4G, and JS under 200 KB before WebGL.
- Respect `prefers-reduced-motion`. Every 3D scene needs an image or video fallback.
- No loading screen longer than 1.5 s. Several studio sites in the inspo take 8 to 15 s to resolve, which is exactly what to avoid.

## Typefaces

Every pick is free under the SIL Open Font License, so there is no license cost. The Geist family covers UI, data and pixel accents. On top of it sit one display serif, one wide grotesk for Robotics and one Arabic family. See them all live in `docs/type/mourad-type-specimen.html`.

| Role | Typeface | Why this one | License and source |
| --- | --- | --- | --- |
| Display serif | Instrument Serif, Regular and Italic | Condensed editorial serif. The true italic powers the one-italic-word headline style from the inspo board | OFL, Google Fonts; one weight (400) plus italic ([source](https://www.serbyte.net/fonts/instrument-serif)) |
| UI and body | Geist Sans | Built for interfaces and body copy, with 9 weights | OFL ([source](https://github.com/vercel/geist-font)) |
| Labels, data, code | Geist Mono | Readable in code and tables, and matches Geist Sans | OFL ([source](https://vercel.com/font/geist)) |
| Pixel accent (Labs only) | Geist Pixel | Five pixel shapes (Square, Grid, Circle, Triangle, Line) on one `ELSH` axis, for counters and playground labels | OFL ([source](https://vercel.com/font/geist)) |
| Wide display (Robotics only) | Archivo, Expanded width | One variable file with weight 100 to 900 and width 62 to 125. Use the wide end for the edge-to-edge ROBOTICS wordmark | OFL ([source](https://fontalternatives.com/fonts/archivo/)) |
| Arabic | Alexandria | Arabic and Latin, variable weight 100 to 900, led by Cairo-born type designer Mohamed Gaber | OFL ([source](https://www.serbyte.net/fonts/alexandria), [project](https://github.com/Gue3bara/Alexandria)) |

**Install note:** load Geist from the `geist` npm package rather than Google Fonts. The Google Fonts version lacks the full glyph set and font-feature-settings support ([source](https://vercel.com/font?type=sans)). Self-host everything through `next/font`, and load only the fonts each site uses.

**Alternative:** Vercel has also released Geist Serif, a high-contrast display serif that shares Geist Sans's cap height and x-height ([source](https://vercel.com/blog/introducing-geist-serif)). It would make the whole system one family. Switch only if it has a true italic, because the headline style depends on one.

**Type scale (desktop to mobile)**

| Token | Font | Size (px) | Line height | Tracking | Used for |
| --- | --- | --- | --- | --- | --- |
| display-xl | Instrument Serif | 128 to 56 | 0.95 | -0.02em | Hero headlines |
| display-l | Instrument Serif | 72 to 40 | 1.0 | -0.015em | Section statements |
| h1 | Geist 500 | 48 to 32 | 1.1 | -0.02em | Page titles |
| h2 | Geist 500 | 32 to 24 | 1.2 | -0.01em | Section titles |
| h3 | Geist 500 | 20 to 18 | 1.3 | 0 | Card titles |
| body | Geist 400 | 17 to 16 | 1.6 | 0 | Paragraphs |
| small | Geist 400 | 14 | 1.5 | 0 | Captions, footnotes |
| label | Geist Mono 500, uppercase | 12 | 1.4 | +0.08em | Nav, tags, eyebrows |
| data | Geist Mono 400, tabular figures | 13 | 1.5 | 0 | Stats, dates, specs |

**Which site uses what**

| Site | Display | Headings and body | Labels and data | Signature touch |
| --- | --- | --- | --- | --- |
| mourad.com | Instrument Serif, one italic word per headline | Geist Sans | Geist Mono | Serif plus mono, the FluxEdit pairing |
| Labs | Geist Mono at display sizes | Geist Sans | Geist Mono | Geist Pixel for counters and playground labels |
| Studio | Instrument Serif | Geist Sans | Geist Mono | Serif italic and grotesk mixed in one headline (Unseen style) |
| Robotics | Archivo Expanded, bold | Geist Sans | Geist Mono for specs and dates | Giant wide wordmark across the bottom of the hero |
| Arabic, all sites | Alexandria | Alexandria | Geist Mono for numbers | Right-to-left layouts mirrored from the same components |

## Icons

Use Phosphor for all standard UI icons, plus a small custom set drawn to match it for anything that carries the Mourad identity.

**Library: Phosphor**

- MIT license. Each icon comes in six hand-drawn weights: Thin, Light, Regular, Bold, Fill and Duotone ([source](https://www.allsvgicons.com/compare/phosphor-vs-lucide/)).
- Use **Light** on marketing pages so icons sit quietly next to large type. Use **Regular** in forms and dense UI, and **Fill** only for active or selected states.
- In server components, import from `@phosphor-icons/react/ssr` ([source](https://allsvgicons.com/blog/phosphor-icons-complete-guide/)).
- Why not Lucide: it is also free and permissive, but it has one stroke style. Phosphor's weights let one set serve both the airy heroes and the dense forms.

**Custom set (drawn in-house)**

| Set | Icons | Where they appear | Style |
| --- | --- | --- | --- |
| Arm glyphs | Mourad monogram, Labs, Studio, Robotics | Lockup matrix, nav, footer switcher, arm cards | Geometric, built from the monogram's shapes |
| Labs pictograms | Software, Design, Hardware, Open source; status glyphs for Exploring, Active, Spun out, Archived | Log tags, project cards, filters | Single-line pictograms in the Teenage Engineering spirit |
| Studio services | Unified presence, Products, AI systems, Internal systems | Services page, home "What we do" | Matches Phosphor Light |
| Robotics trades and steps | Drywall, plaster, paint, tile, ceiling; scan, plan, finish, check | Approach page, concept diagram, progress tags | Matches Phosphor Light |

**Rules**

- Draw custom icons on Phosphor's grid at its Light weight so they sit naturally next to library icons.
- Icons use `currentColor` so they pick up each site's text and accent colors.
- Arrows in links are typed characters, not icons: → for internal links, ↗ for external ones.
- No emoji anywhere on the sites.
- Every icon-only button gets an `aria-label`, and tap targets are at least 44 × 44 px.

## CTA system

Each screen has one primary CTA. Labels start with a verb and say exactly what happens, and arrows show where a link goes. Page-by-page CTAs are listed in each site's plan.

**Button styles** (changed 5 Dec 2026, by the founder: square buttons after a "pixel dissolve" reference, replacing the pills; `@mourad/ui/Button`)

| Style | Looks like | Use it for |
| --- | --- | --- |
| Primary | Square, with a 1 px ink border: the label in mono capitals, a dashed rule, then a sign (→ internal or sending, ↗ external, + opening in place). On hover or keyboard focus, the hero grid's squares dissolve in over it and in a ring two cells deep round it. The squares are in the arm's color on an arm's action, else in ink. Under a mouse, the squares near the cursor glow, and the 2 × 2 block nearest it is the brightest, its cells swollen until they touch. On ink buttons the letters over that block turn black; on an arm's color they never do | The one main action on a screen |
| Secondary | The same, with a quieter 1 px border (`--border-control`). Compact (36 px) for the nav's Contact | The alternative action next to a primary |
| Text link | Underlines on hover, ending in → (internal) or ↗ (external) | Inline links and third-level actions |
| Card link | The whole card is clickable, and an arrow slides in on hover | Arm cards, case studies, log entries, projects |

**Label rules**

- A verb plus an object, in 2 to 4 words: "Send a brief", not "Submit".
- Never "Learn more" or "Click here". Say what the reader will get.
- The same action has the same label on every site.
- External links end with ↗, and open in the same tab unless they would interrupt a form.

**Global CTAs (on every page of each site)**

| Site | Nav button (top right) | Footer CTA | Shared footer |
| --- | --- | --- | --- |
| mourad.com | "Contact" | "Get in touch" | Arm switcher (Mourad, Labs, Studio, Robotics) and the contact email |
| Labs | "GitHub ↗" | "Subscribe via RSS" | Same |
| Studio | "Start a project" | "Book a call" | Same |
| Robotics | "Become a pilot site" | "Get updates" | Same |

## Build order

Build Studio and mourad.com first: Studio can bring in paid work now, and every other site links back to the parent. Labs and Robotics follow once they have real content to show.

| Phase | Weeks (rough, part-time) | Scope | Gate before the next phase |
| --- | --- | --- | --- |
| 0 · Foundations | 1 to 3 | Secure the domain, monogram and wordmark, tokens/fonts/repo, four skeleton deploys | Domain owned and mark approved |
| 1 · mourad.com + Studio | 4 to 9 | Parent hero and three arm cards, Studio case studies, brief form and Cal.com, Studio goes unlisted | 3 case studies cleared to publish |
| 2 · Labs | 10 to 14 | Build log engine, letter playground, repos and live demos, public launch | 3 posts, 2 repos, 5 working letters |
| 3 · Robotics | 15 to 18 | Concept room scene, progress log, pilot-site form, hiring page | Concepts clearly labeled, every statistic sourced |

The weeks are rough estimates for evenings and weekends alongside day jobs.

**One exception:** if the upcoming enterprise pitch comes before week 9, build the one-page pitch-ready Studio site first. It needs only the domain and the design tokens from Phase 0 (see the Studio plan).

## Content rules and open decisions

The fastest way to lose the "these people are good" reaction is one fake-looking number, so the rules come first.

**Content rules (all sites)**

- Every number on a page must be real and checkable. No placeholder stats, made-up client counts or invented times.
- A section stays hidden until it has real content behind it. A thin client wall or an empty "spun out" list hurts more than no section at all.
- Client names, logos and screenshots need written permission. Work done under an NDA can't be shown, even anonymized, unless the client agrees.
- Robotics shows concepts clearly labeled as concepts. No specs or performance claims until a prototype has been measured.
- Every page needs a real Open Graph image, title and description.

**Open decisions**

- [x] **Domain:** buying `mourad.com`. Decided.
- [ ] **Monogram and wordmark:** the 3D hero on mourad.com depends on the mark, so design it before any hero work is final.
- [ ] **Language:** English first? Arabic for Studio probably matters for Egyptian enterprise clients. Plan right-to-left support in the design system now even if Arabic ships later.
- [ ] **Studio visibility:** decide whether studio.mourad.com launches public, unlisted (noindex, shared by link only) or private.
- [ ] **Accent colors:** confirm or replace the starting accents above.
- [x] **Fonts:** picked, all free and open-licensed. See Typefaces.
