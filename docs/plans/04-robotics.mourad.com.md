# robotics.mourad.com

> **Paused, 4 Dec 2026 (founder).** Robotics is part of Labs until its first project needs a site of its own. Nothing in this plan is built; `robotics.mourad.com` stays reserved. Its robotics work is shown on labs.mourad.com, as concepts, labelled.

Robotics is pre-product, so the site has to make a vision credible and recruit what the project needs next: pilot sites, engineers and funding. Honesty is the brand here. Concepts are labeled as concepts, and progress is dated.

## Audience and goal

- **Who:** contractors and developers with projects in the finishing phase, robotics and mechanical engineers, and investors.
- **Primary action:** apply to be a pilot site.
- **Secondary actions:** join the team, or get in touch as an investor.
- **Measure:** pilot-site applications and qualified engineering applicants.

## Sitemap

1. `/` Home
2. `/approach`: the problem, how the system works and what comes first
3. `/progress` and `/progress/[slug]`: dated milestones, using the same engine as the Labs log
4. `/pilot`: what a pilot site gets, what we need, and the application form
5. `/careers`: open roles
6. `/contact`

## Homepage, section by section

1. **Hero: the shell becomes a room.** It opens on a raw concrete room with the structure done and nothing else.
   - As you scroll, a BIM-style wireframe of the finished interior assembles over the concrete, then the finished surfaces fill in.
   - A giant ROBOTICS wordmark runs edge to edge along the bottom (Bedrock style).
   - The headline is the promise in one line, for example "Everything after the *skeleton*."
2. **The problem.** What interior finishing costs in time, labor and rework once the structure is up. Use only sourced numbers, each with a link. No source, no number.
3. **How it works.** A simple four-step diagram, labeled as a concept: scan the shell, plan from the building model, finish the surfaces, then check the result against the model.
4. **Progress.** The latest dated milestones, with photos and video from real tests as soon as they exist.
5. **The machine.** While the hardware is in development, show clearly labeled concept renders. Once a prototype exists, switch to macro studio photography of real parts (Figure style): the tool head, sensors and joints.
6. **Pilot program.** What a pilot site gets, what we need from the site (a project in the finishing phase, access and a site lead), and the form.
7. **Team and hiring.** The roles open now.

## Pages, sections and CTAs

Robotics uses Archivo Expanded for display type, Geist Mono for dates and specs, hi-vis yellow on primary buttons, and the custom trade and step icons.

| Page | Sections, in order | Primary CTA | Secondary CTA |
| --- | --- | --- | --- |
| `/` Home | Shell-to-room scroll hero with the ROBOTICS wordmark → The problem → How it works (concept) → Latest progress → The machine (concept renders, later photography) → Pilot program band → Team and roles → Footer | "Become a pilot site" | "Follow progress" |
| `/approach` | The problem, with sourced numbers → What "after the skeleton" covers → How it works (scan, plan, finish, check) → What we tackle first → Why Egypt, why now → CTA band | "Become a pilot site" | "See progress" |
| `/progress` | Header → Milestone timeline (newest first, with photos and video) → What's next → Email signup | Card link: "Open update" | "Get updates" |
| `/progress/[slug]` | Date and milestone → What we tested → Footage → What we learned → What's next → Previous and next update | "Get updates" | "Become a pilot site" |
| `/pilot` | What a pilot is → What the site gets → What we need from the site → How a pilot runs, step by step → FAQ (safety, insurance, disruption to the site) → Application form | "Apply as a pilot site" | "Talk to us first" |
| `/careers` | Mission in one paragraph → Open roles → How the team works → Hiring steps | "Apply for this role" | "Introduce yourself" |
| `/contact` | Route chooser (investor, press, partner, other) → Short form → Direct email | "Send message" | "Become a pilot site" |

## Visual direction

- **Materials:** raw concrete, white plaster and gypsum board, with hi-vis yellow as the single accent.
- **Texture:** fluted glass that doubles as a stud-wall pattern, and lines-on-concrete motifs taken from layout marking (Dusty), drawn with Immersive Garden's restraint.
- **Photography:** documentary footage from real Egyptian sites with real crews and a cinematic grade, not stock.

## Peers to benchmark

| Company | What they do | What to learn |
| --- | --- | --- |
| Dusty Robotics | Prints layout drawings onto jobsite floors | Real site photography and contractor logos; beat its template design |
| Bedrock Robotics | Autonomy for heavy construction equipment | Cinematic jobsite video and the edge-to-edge wordmark |
| Canvas | Robotic drywall finishing | The closest interior-finishing peer; review its site manually (it didn't load during capture) |

## Interaction and tech notes

- The hero is one React Three Fiber scene driven by GSAP ScrollTrigger: a compressed room model plus two material states (raw and finished).
- Mobile and reduced motion get a short looping video of the same transition.
- Progress entries reuse the Labs log components and content schema.

## Open questions

- [ ] Which interior trade comes first (for example drywall, plastering, painting or tiling)? The hero and the pilot page should name it.
- [ ] Is the first market Egypt only, or the Gulf too? This affects language and which logos to pursue.
- [ ] How much of the approach can be public without giving away the technical advantage?
- [ ] Which sources will back the problem statistics?

## Launch checklist

- [ ] Hero scene with a video fallback
- [ ] Problem section with every number sourced
- [ ] Concept diagram, clearly labeled
- [ ] 2 or more dated progress entries
- [ ] Pilot application form tested
- [ ] At least one open role posted
