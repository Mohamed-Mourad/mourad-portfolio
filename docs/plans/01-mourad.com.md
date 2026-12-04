# mourad.com

> **Decision, 4 Dec 2026 (founder): Robotics is part of Labs.** Labs already does hardware, and the first robotics project starts in months. Mourad has two arms, Labs and Studio; `robotics.mourad.com` stays reserved. Where this file says three arms or Robotics, read Labs.

mourad.com is the front door. Within 10 seconds a visitor should understand that Mourad is one senior team with three arms, and click into the one that fits them.

## Audience and goal

- **Who:** senior hires, partners, large clients and investors who heard the name and want to know whether Mourad is real.
- **Primary action:** click into Labs or Studio.
- **Secondary action:** email or book a call. Careers comes later.
- **Measure:** the share of visitors who click through to an arm, plus contact requests per month.

## Sitemap

1. `/` Home (does almost all the work)
2. `/about` What Mourad believes, how the arms relate, and the founder note
3. `/careers` Open roles across all arms (hidden until there is a real opening)
4. `/contact` One form that routes to the right arm

Later: `/writing` for essays, `/press` for a press kit, and Arabic.

## Homepage, section by section

1. **Hero: the backlit monogram.** The Mourad mark as a 3D object, lit from behind like Vercel's triangle, over vertical light striations like FluxEdit's background.
   - Headline in the editorial serif with one italic word, a one-line mono subline and no CTA button. The three cards below are the CTA.
   - The navigation is written as a sentence ("Labs, Studio, About"), with a small Contact pill at the right.
   - A small "● Cairo 00:15" live local clock at top right gives a basement-style live detail that is always true.
2. **The two arm cards.** Two cards peek up from the bottom edge of the hero, following FluxEdit's layout.
   - Each card is a type-led door: the arm's name, one line on what it does, and its subdomain, with the whole card as one link.
   - Each card shows its arm's work, built by the lines of light that fall from the MOURAD letters, in the same engraved striation language ("the works"): a circuit board whose traces route themselves and whose parts seat into place for **Labs**; interface panels snapping into a layout and an abstract workflow running node to node for **Studio**; an interior-finishing robot working a wall from rough to finished for **Robotics**, labelled **Concept**. Each builds once, the first time its card is in view, within 5 s, then holds still; it answers the pointer on hover.
   - On hover, a contribution-grid border ripples around the card in its accent, and the work answers the cursor (a part lights and is labelled; the interface responds; the robot turns to the spot and plans its arm there). Nothing lifts or fills. The card stays one link, and nothing in it is focusable.
   - Specs: `docs/design/mourad-com/04-hero-revision.md` (cards, grid) and `docs/design/mourad-com/09-the-works.md` (the works, pending the founder's 10-second cold test). The creatures that were here before (an octopus, a butterfly and a robot spider) were archived on 26 Nov 2026: `archive/creatures/README.md`.
3. **News (01).** The latest work from both arms, as an index (the founder's choice, 4 Dec 2026): a dated ruler reading from "Now", then a list of projects at the left. Pointing at or focusing a project fills the right side with a bento of its screenshots and a feature written out. Images are engraved in the bars of light and develop into the real image as their bento comes up. There is an arm filter (All, Labs, Studio, Robotics).
4. **How we work (02).** A wordless isometric figure drawn with Hairline, on a plate beside a key that names the arms and what passes between them (tools and ideas from Labs, revenue from Studio). The two are linked both ways. Three concepts are built for the founder to choose from: the relay, the platforms and the workshop. Then how a Studio commission works, as four steps on one rail (`diagram-design`): brief, proposal, build, launch.
5. **A line from the founder (03).** One sentence of vision at display size, signed "Mohamed Mourad, Founder, Cairo" with the live clock. A taller band of light falls onto it, so the page's last words before the footer are lit like its first. The team section was considered and dropped (4 Dec 2026).
6. **Footer.** Contact email, careers link and city, with a giant MOURAD wordmark running edge to edge (Bedrock style).

**Changed on 4 Dec 2026 (founder's structure):** the statement, "How the arms connect" and "Latest from all three" are removed from the home page. The long founder note moves to `/about`; the home page keeps one line.

**Spec:** `docs/design/mourad-com/16-home-v2.md`. **Prompt:** `prompts/11-home-v2.md`.

**Preview placeholders.** Until real work and photos are cleared, preview builds fill News with marked placeholders, so the founder can judge the layout. They never reach production (spec 16, section 2).

## Pages, sections and CTAs

Every page with its sections in order. Fonts and icons follow the overview (Instrument Serif headlines, Geist body, Geist Mono labels).

| Page | Sections, in order | Primary CTA | Secondary CTA |
| --- | --- | --- | --- |
| `/` Home | Hero (wordmark, headline, mono subline) → Two arm cards → News → How we work → A line from the founder → Footer | Arm cards: "Enter Labs", "Enter Studio" | "Get in touch" |
| `/about` | Opening statement → What we believe (editorial list) → Founder note, long version → Where we work (Cairo) → Footer | "Start a project" (to Studio) | "See open roles" (once roles exist) |
| `/careers` | Intro: how we hire → Open roles grouped by arm (or a short note when there are none) → How we work → Hiring steps → Footer | "Apply for this role" | "Introduce yourself" |
| `/contact` | "I want to…" chooser (work with Studio, talk about Labs, something else) → Short form for the chosen route → Direct email and city → Footer | "Send message" | "Book a call" (Studio route only) |
| `/privacy` | Plain-language summary → What we collect (cookieless analytics, form submissions) → Contact for data requests | None | "Get in touch" |
| 404 | Monogram → "This page isn't built yet" line → Links to the three arms | "Back to home" | Arm links |

## Headline drafts

**Chosen, 4 Dec 2026:** "Software for clients. Experiments in the *open*." It replaces "One team. Three ways to *build*." (29 Nov 2026).

- "One team. Three ways to *build*."
- "We build software, products, and the machines that *finish* buildings."
- "Ideas in Labs. Craft in Studio. *Machines* in Robotics."

## Interaction and tech notes

- The monogram is a React Three Fiber scene with one material (brushed metal or frosted glass to start) and a light that follows the cursor slightly.
- The first paint is a pre-rendered still of the same scene, so the page looks finished before WebGL loads.
- The striations are a lightweight fragment shader. If performance drops, use a looping video fallback.
- The "Latest" feed reads from the shared `content` package, so publishing on any arm updates the parent site on the next deploy.

## Launch checklist

- [ ] Domain secured and DNS on Vercel
- [ ] Monogram final, with the 3D model exported (GLB, compressed)
- [ ] Hero headline chosen
- [ ] Three arm cards with their works built (`09-the-works.md`), after the cold test passes
- [ ] Statement paragraph written
- [ ] News has real, cleared content (preview placeholders never ship)
- [ ] The founder's line written
- [ ] How we work and every chart pass spec 16, section 5
- [ ] Shelf test passed for every section (spec 16, section 7)
- [ ] Contact form routing tested
- [ ] Open Graph image, favicon, `robots.txt`, sitemap
- [ ] Lighthouse: performance above 90 on mobile
