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

**Rule (founder, 5 Dec 2026): say each thing once.** Each arm is described once on the home page, on its card, and linked twice: the card and the footer. No section re-describes the arms. The name's light falls once, from the letters to the top of the cards, and fades out there; nothing below the cards relights it.

1. **Hero.** The MOURAD wordmark in bars of light, the light falling from its letters and fading out above the cards.
   - Headline in the editorial serif with one italic word ("Software for clients. Experiments in the *open*."), and the mono subline "One senior team in Cairo." No CTA button: the cards are the way in.
   - The navigation is "About", with the live "● Cairo 00:15" clock and a small Contact pill at the right. The arms are not in the nav on the home page.
2. **The two arm cards.** Two type-only cards at the bottom of the first screen: the arm's name, one line on what it does, and a small ↗. The whole card is one link. On hover a contribution-grid border ripples around the card in its accent. No drawings or animation inside the cards (the works were removed on 5 Dec 2026); a real screenshot can go there once there is real work to show.
3. **News (01).** The latest work from both arms, as an index: a dated ruler reading from "Now", then a list of projects at the left, each row naming its arm. Pointing at or focusing a project fills the right side with a bento of its screenshots and a feature written out. No arm filter.
4. **How we work (02).** How a Studio commission works, as four steps on one rail: brief, proposal, build, launch, with a drawing for each (spec 18), and "Start a project" in the section header, which grows into the brief form (spec 19). No subheading: the section is the commission. The cutaway of the two rooms moved to /about (founder, 5 Dec 2026): on the home page it sat between the visitor and the commission, and told a client the least.
5. **A line from the founder (03).** One sentence of vision at display size, signed "Mohamed Mourad, Founder, Cairo" with the live clock.
6. **Footer.** Contact email, the Labs and Studio links, careers (once there are roles), privacy and city, with a giant MOURAD wordmark running edge to edge.

**Changed on 4 Dec 2026 (founder's structure):** the statement, "How the arms connect" and "Latest from all three" are removed from the home page. The long founder note moves to `/about`; the home page keeps one line.

**Spec:** `docs/design/mourad-com/16-home-v2.md`. **Prompt:** `prompts/11-home-v2.md`.

**Preview placeholders.** Until real work and photos are cleared, preview builds fill News with marked placeholders, so the founder can judge the layout. They never reach production (spec 16, section 2).

## Pages, sections and CTAs

Every page with its sections in order. Fonts and icons follow the overview (Instrument Serif headlines, Geist body, Geist Mono labels).

| Page | Sections, in order | Primary CTA | Secondary CTA |
| --- | --- | --- | --- |
| `/` Home | Hero (wordmark, headline, mono subline) → Two arm cards → News → How we work → A line from the founder → Footer | Arm cards: "Enter Labs", "Enter Studio" | "Get in touch" |
| `/about` | Opening statement → What we believe (editorial list) → Founder note, long version → Where we work (Cairo, then the cutaway of the two rooms and its key) → Footer | "Start a project" (to Studio) | "See open roles" (once roles exist) |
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
- [ ] Two arm cards, type only, with their final lines
- [ ] Statement paragraph written
- [ ] News has real, cleared content (preview placeholders never ship)
- [ ] The founder's line written
- [ ] How we work and every chart pass spec 16, section 5
- [ ] Shelf test passed for every section (spec 16, section 7)
- [ ] Contact form routing tested
- [ ] Open Graph image, favicon, `robots.txt`, sitemap
- [ ] Lighthouse: performance above 90 on mobile
