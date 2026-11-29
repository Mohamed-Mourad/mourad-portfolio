# studio.mourad.com

Studio wins client work and filters for good clients. Its first real test is an upcoming enterprise pitch: a large group will look up "Mourad Studio" around the meeting. So a credible one-page version should be live before the pitch, even if the full site comes later.

## Audience and goal

- **Who:** enterprises in Egypt and the Gulf that need group-level digital work, plus founders and startups that need a senior product team.
- **Primary action:** send a project brief.
- **Secondary action:** book a call through Cal.com.
- **Measure:** qualified briefs per month, and how many become calls and then signed work.

## Two versions

| Version | When | What it contains | Visibility |
| --- | --- | --- | --- |
| Pitch-ready | Before the enterprise meeting (about 2 weeks of work) | One page: hero, capabilities, how we work, 2 or 3 work samples, contact | Unlisted (noindex), linked from the proposal and email signature |
| Full site | After 3 case studies are cleared to publish | Everything in the sitemap below | Public, once the studio should be visible |

## Sitemap (full site)

1. `/` Home
2. `/work` and `/work/[slug]`: case studies
3. `/services`: capabilities, framed by outcome
4. `/process`: how an engagement runs
5. `/about`: the team, kept general at first
6. `/contact`: the project brief form plus booking

## Homepage, section by section

1. **Hero: a crafted live scene.** Case-study screens floating in a 3D space behind fluted glass, in the Studio coral accent. It combines basement's "the hero is the work" with Pelmatech's glass.
   - Headline in the serif, with one italic word.
   - One white "Start a project" pill.
2. **Proof.** Start with 3 deep case-study cards, each with an outcome number. Add a client logo wall (basement style) only once there are 6 or more logos with permission. A thin wall looks worse than none.
3. **What we do**, framed by outcome rather than by technology:
   - **Unified digital presence:** one design system across many sites, with a central CMS, review before deploy and automated design-system tests.
   - **Products:** web and mobile products designed and built end to end.
   - **AI systems:** agents, automation and AI features inside real workflows.
   - **Internal systems:** ERPs and operational tools built for how the company works.
4. **How we work.** Discovery, then a fixed-price Phase 1, then estimated later phases. Publishing the model builds trust without publishing prices.
5. **Team.** Describe it as a senior team without individual bios for now; the team is covered in person.
6. **Contact.** The brief form (below) and a booking link.

## Pages, sections and CTAs

Studio uses Instrument Serif headlines that mix in Geist (Unseen style), the coral accent on primary buttons, and the custom service icons.

| Page | Sections, in order | Primary CTA | Secondary CTA |
| --- | --- | --- | --- |
| Pitch-ready one-pager | Hero → What we do (4 services) → How we work → 2 or 3 work samples → Contact | "Start a project" | "Book a call" |
| `/` Home (full site) | Live scene hero → Proof (case-study cards, later the logo wall) → What we do → How we work → Team line → Contact band | "Start a project" | "See the work" |
| `/work` | Header → Filter by service → Case-study cards with outcome numbers | Card link: "Read case study" | "Start a project" |
| `/work/[slug]` | Hero (UI over textured background, client or sector) → Outcome numbers → The problem → What we built (screens) → How we worked → Stack and timeline → Next case study → CTA band | "Start a similar project" | "Next case study →" |
| `/services` | Intro → One block per service (outcome, what's included, a typical engagement, an example) → Engagement model → CTA band | "Start a project" | "See how we work" |
| `/process` | Phase diagram (Discovery, fixed-price Phase 1, estimated later phases) → What you get at each step → Quality (review before deploy, automated tests) → FAQ → CTA band | "Book a call" | "Send a brief" |
| `/about` | Statement → How the team is set up (senior people) → Principles → Where we are → CTA band | "Start a project" | "See the work" |
| `/contact` | Project brief form → Booking calendar → Direct email | "Send brief" | "Book a call" |
| `/contact/thanks` | Confirmation → What happens next and when → Booking calendar | "Book a call" | "See the work" |

The CTA band is one shared component: a short line in the serif plus the primary and secondary buttons. Every page ends with it, so no page is a dead end.

## Case study template

- The product UI shown over a textured art or photo background (Cursor style), never on a flat gradient.
- Problem, what we built, the outcome with real numbers, stack, timeline and our role.
- Client name and visuals only with written permission. Otherwise describe the client by sector and scale, and only with their agreement.
- Where client work can't be shown yet, Labs projects can stand in, labeled honestly as our own work.

## Project brief form

- Name, company, role and email.
- What you need: chips for presence, product, AI and internal systems.
- **Budget range:** a select with 4 or 5 bands. It filters out poor fits, and over time shows what different clients expect to spend, which helps with pricing.
- Timeline, and a link to anything relevant.
- On submit: an email through Resend, an auto-reply with the booking link, and a saved row in a small database to track the pipeline.

## Launch checklist

**Pitch-ready version**

- [ ] One-page layout using the shared design system
- [ ] Hero with a still image first (the 3D scene can follow)
- [ ] Capabilities and how-we-work sections written
- [ ] 2 or 3 work samples cleared to show
- [ ] Brief form and booking working
- [ ] Set to noindex, then linked from the proposal

**Full site**

- [ ] 3 case studies cleared to publish
- [ ] 3D hero scene
- [ ] Services and process pages
- [ ] Decision made on going public
