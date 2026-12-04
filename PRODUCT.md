# Product

<!-- impeccable:product-schema 1 -->

Sources: `docs/plans/00-overview.md`, `docs/plans/01-mourad.com.md`, `CLAUDE.md`, and the founder's answers on 22 Nov 2026. Scope of this record: **mourad.com**, the parent site. The arm sites (Labs, Studio) get their own records when they are built.

**Decision, 4 Dec 2026 (founder): Robotics is part of Labs.** Labs already does hardware, and the first robotics project starts in months. Mourad has two arms; `robotics.mourad.com` stays reserved. The hero headline is "Software for clients. Experiments in the *open*."

## Platform

web

## Stack

Decided in `CLAUDE.md` and `docs/plans/00-overview.md`, not delegated:

- Turborepo, pnpm workspaces, TypeScript everywhere.
- Next.js App Router, one app per site (`apps/mourad` for mourad.com).
- Shared packages: `packages/ui` (tokens and components), `packages/three` (React Three Fiber scenes and shaders), `packages/content` (MDX and schemas), `packages/config`.
- Motion: CSS for simple state changes, GSAP for timelines, Lenis for smooth scroll, React Three Fiber plus drei for WebGL.
- Hosting on Vercel, one project per subdomain.

## Users

Senior hires, partners, large clients and investors who heard the name "Mourad" and want to know whether it is real. They arrive cold, judge in seconds, and need to find the arm that fits them.

## Product Purpose

mourad.com is the front door of Mourad, a parent company with two arms: Labs and Studio. Its one job is to make a visitor think "these people are serious" and route them to an arm.

- **Primary action:** click into Labs or Studio.
- **Secondary action:** email or book a call. Careers comes later.
- **Success measure:** the share of visitors who click through to an arm, plus contact requests per month.
- Within 10 seconds a visitor should understand that Mourad is one senior team with two arms: software for clients, experiments in the open.

## Positioning

One senior team with two arms. Labs explorations feed Studio; Studio revenue funds Labs. Robotics is Labs work (since 4 Dec 2026). Based in Cairo. No headcount is stated publicly. (Confirmed by the founder, 22 Nov 2026.)

## Operating Context

- Three sites share one brand, one design system and one codebase: mourad.com, labs.mourad.com, studio.mourad.com (robotics.mourad.com is reserved). The arm sites are separate origins (subdomains).
- mourad.com is the only page that has to impress every audience. Each arm site serves one audience.
- What each arm is:
  - **Labs:** open-source work, design and product explorations, hardware and robotics experiments. Its robotics work is construction robotics for interior finishing, after the building skeleton is complete. Pre-product.
  - **Studio:** client work.
- Sitemap for mourad.com: `/` (does almost all the work), `/about`, `/careers` (hidden until there is a real opening), `/contact`, `/privacy`, 404.
- Build order: Studio and mourad.com first; Labs follows once it has real content.

## Capabilities and Constraints

- **No fake numbers.** Every stat, count, date or claim on a page must be real and checkable. Placeholder copy is marked in code and with a `data-placeholder` attribute, never on the page itself; in development a small badge counts and lists it. No placeholder illustrations and no fake UI: an empty slot stays empty or holds the site's own material.
- A section stays hidden until it has real content behind it.
- Client names, logos and screenshots need written permission. NDA work can't be shown, even anonymized, unless the client agrees.
- **The creatures were tried and archived** (26 Nov 2026, founder): a creature per card as a metaphor for its arm was too indirect to pass the 10-second test. The cards now show each arm's work instead (`docs/design/mourad-com/09-the-works.md`).
- Robotics work (in Labs) shows concepts clearly labeled as concepts. No specs or performance claims until a prototype has been measured.
- Performance budget: LCP under 2.0 s on a mid-range phone over 4G; under 200 KB of JS before WebGL. First paint is static HTML and CSS with a still of the hero; WebGL enhances after. No loading screen longer than 1.5 s.
- Fonts are self-hosted. No Google Fonts CDN at runtime. Each app loads only the fonts it uses.
- CTA labels are a verb plus an object in 2 to 4 words, never "Learn more" or "Click here". Arm cards: each card's accessible name begins with its subdomain and "Enter Labs" (or Studio); on screen the card shows the arm name and the subdomain with ↗ (founder's revision, 22 Nov 2026). Nav button: "Contact". Footer CTA: "Get in touch".
- The nav "Contact" pill links to `/contact`. That page is not built yet. (Founder's decision, 22 Nov 2026.)
- Arrows in links are typed characters: → internal, ↗ external. No emoji anywhere.

**Open decisions**

- Wordmark typeface: the logo is the name "Mourad" set in type (founder, 22 Nov 2026). The hero sets it in Instrument Serif, which stays provisional (founder, 29 Nov 2026).
- Hero headline: **decided** (founder, 29 Nov 2026): "One team. Three ways to *build*."
- Language: English first; whether and when Arabic ships is undecided. Right-to-left support is planned in the design system.
- Accent colors: **confirmed** (founder, 29 Nov 2026): Labs #2f6bff, Studio #ff6a4d, Robotics #ffd21f.
- Public contact email and the per-route inboxes: not decided. The site shows a marked placeholder (hello@mourad.com); the routes read `CONTACT_TO_*` from the environment.
- Studio booking: the founder will build a custom booking page later (29 Nov 2026). "Book a call" stays hidden until `NEXT_PUBLIC_CALCOM_STUDIO` holds its link.
- Copy waiting for approval: the statement paragraph, the founder note, the About statement and principles (drafted from true facts only, marked as placeholders).
- Studio visibility at launch (public, unlisted or private): undecided.

## Brand Commitments

- Name: Mourad. Arms: Mourad Labs, Mourad Studio.
- One mark: the name "Mourad" set in type. There is no monogram and no arm matrix beside it (founder, 22 Nov 2026; this supersedes the monogram described in `docs/plans/`).
- The visual direction is pinned by `docs/plans/` and `docs/design/`; skills work inside it and never replace it.
- The team is described as senior people, with no headcount.
- City: Cairo.

## Evidence on Hand

- Typefaces chosen and licensed (SIL OFL): see `docs/type/mourad-type-specimen.html`.
- Inspiration board with screenshots: `docs/inspo/inspo.md`.
- Domain: buying `mourad.com` is decided.
- **Absent, and not to be fabricated** (founder, 22 Nov 2026): no real Labs experiment, no Studio case study cleared to publish, no Robotics visual, no client logos, no stats, no testimonials, no prototype footage. Anything standing in for these must be a labeled placeholder.

## Product Principles

1. Prove seriousness through restraint and finish, not through claims.
2. One job per site, one primary action per screen. On mourad.com the three arm cards are the CTA.
3. Only true things on the page. A hidden section beats a thin or invented one.
4. The page is finished at first paint. Spectacle is layered on top and never blocks content.
5. One brand, four sites: shared system, with each arm's accent used only where it belongs. The parent uses all three accents, sparingly.

## Accessibility & Inclusion

- Color contrast meets WCAG AA. Focus is always visible. Tap targets are at least 44 px. Icon-only buttons have `aria-label`s.
- Every animation has a `prefers-reduced-motion` equivalent. Nothing loops forever without pausing off-screen. Every 3D scene has an image or video fallback.
- Arabic and right-to-left layouts are planned for; they mirror the same components.
