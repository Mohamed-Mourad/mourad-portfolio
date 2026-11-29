# mourad.com

mourad.com is the front door. Within 10 seconds a visitor should understand that Mourad is one senior team with three arms, and click into the one that fits them.

## Audience and goal

- **Who:** senior hires, partners, large clients and investors who heard the name and want to know whether Mourad is real.
- **Primary action:** click into Labs, Studio or Robotics.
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
   - The navigation is written as a sentence ("Labs, Studio, Robotics, About"), with a small Contact pill at the right.
   - A small "● Cairo 00:15" live local clock at top right gives a basement-style live detail that is always true.
2. **The three arm cards.** Three cards peek up from the bottom edge of the hero, following FluxEdit's layout.
   - Each card is a type-led door: the arm's name, one line on what it does, and its subdomain, with the whole card as one link.
   - Each card shows its arm's work, built by the lines of light that fall from the MOURAD letters, in the same engraved striation language ("the works"): a circuit board whose traces route themselves and whose parts seat into place for **Labs**; interface panels snapping into a layout and an abstract workflow running node to node for **Studio**; an interior-finishing robot working a wall from rough to finished for **Robotics**, labelled **Concept**. Each builds once, the first time its card is in view, within 5 s, then holds still; it answers the pointer on hover.
   - On hover, a contribution-grid border ripples around the card in its accent, and the work answers the cursor (a part lights and is labelled; the interface responds; the robot turns to the spot and plans its arm there). Nothing lifts or fills. The card stays one link, and nothing in it is focusable.
   - Specs: `docs/design/mourad-com/04-hero-revision.md` (cards, grid) and `docs/design/mourad-com/09-the-works.md` (the works, pending the founder's 10-second cold test). The creatures that were here before (an octopus, a butterfly and a robot spider) were archived on 26 Nov 2026: `archive/creatures/README.md`.
3. **The statement.** One paragraph in the Anthropic style: a sans-bold claim running into a serif explanation of what Mourad is and why the three arms belong together.
4. **How the arms connect.** The LABS / STUDIO / ROBOTICS lockup drawn as a small diagram: Labs explorations feed Studio and Robotics, and Studio revenue funds Labs.
5. **Latest from all three.** The three newest dated items from across the arm sites, pulled automatically at build time. They show the company is moving.
6. **Founder note.** A short first-person note. Describe the team as senior people, with no headcount until it is a number you want public.
7. **Footer.** Contact email, careers link and city, with a giant MOURAD wordmark running edge to edge (Bedrock style).

## Pages, sections and CTAs

Every page with its sections in order. Fonts and icons follow the overview (Instrument Serif headlines, Geist body, Geist Mono labels).

| Page | Sections, in order | Primary CTA | Secondary CTA |
| --- | --- | --- | --- |
| `/` Home | Hero (monogram, headline, mono subline) → Three arm cards → Statement → How the arms connect → Latest from all three → Founder note → Footer | Arm cards: "Enter Labs", "Enter Studio", "Enter Robotics" | "Get in touch" |
| `/about` | Opening statement → What we believe (3 to 5 principles) → The three arms and how work moves between them (diagram) → Founder note → Where we work (Cairo) → Footer | "Start a project" (to Studio) | "See open roles" (once roles exist) |
| `/careers` | Intro: how we hire → Open roles grouped by arm (or a short note when there are none) → How we work → Hiring steps → Footer | "Apply for this role" | "Introduce yourself" |
| `/contact` | "I want to…" chooser (work with Studio, talk about Labs, partner on Robotics, something else) → Short form for the chosen route → Direct email and city → Footer | "Send message" | "Book a call" (Studio route only) |
| `/privacy` | Plain-language summary → What we collect (cookieless analytics, form submissions) → Contact for data requests | None | "Get in touch" |
| 404 | Monogram → "This page isn't built yet" line → Links to the three arms | "Back to home" | Arm links |

## Headline drafts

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
- [ ] Contact form routing tested
- [ ] Open Graph image, favicon, `robots.txt`, sitemap
- [ ] Lighthouse: performance above 90 on mobile
