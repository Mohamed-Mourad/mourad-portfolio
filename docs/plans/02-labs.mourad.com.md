# labs.mourad.com

Labs proves range: everything on the site is a working thing with a date on it. It should read like a research lab's notebook, not a portfolio, because future spin-out companies start here.

## Audience and goal

- **Who:** developers, designers, possible co-founders and senior hires, and investors looking for teams that ship.
- **Primary action:** play with an experiment, then open its log entry or repo.
- **Secondary action:** follow (RSS, GitHub) or get in touch about a project.
- **Measure:** repo stars and forks, return visitors, and inbound messages from builders.

## Sitemap

1. `/` Home: the playground hero plus the latest log entries
2. `/log` and `/log/[slug]`: dated entries with embedded live demos
3. `/projects` and `/projects/[slug]`: open-source and product explorations, each with a status of Exploring, Active, Spun out or Archived
4. `/hardware/[slug]`: spec-sheet pages for hardware experiments (hidden until the first one)
5. `/playground`: every live experiment on one page
6. `/about`: how Labs works and what "spin out" means here

## Homepage, section by section

1. **Hero: the MOURAD LABS playground.** Each of the nine letters is a live, interactive experiment, following Ink & Switch's Tenfold.
   - Launch with 5 live letters. The others are static line art, swapped in as new experiments ship, so the hero grows with the lab.
   - Clicking a letter opens its log entry.
   - A mono counter shows the number of experiments shipped, calculated from the content.
2. **The build log.** A vertical timeline of dated cards in the Physical Intelligence style, each with a title, date, two-line abstract, a Software / Design / Hardware tag and a status chip.
3. **Projects.** A grid of name, one line, status and repo link. Show GitHub stars only once they are worth showing.
4. **Hardware** (hidden until the first build). Spec sheets set as typography, with large cropped product renders and short bilingual micro-labels, following Teenage Engineering.
5. **Spun out** (hidden until the first spin-out). Projects that became their own companies.
6. **Footer.** Open-source license stance, how to contribute, RSS and GitHub.

## Pages, sections and CTAs

Labs uses Geist Mono for headlines, Geist Pixel for counters and playground labels, and the custom Labs pictograms for tags and status.

| Page | Sections, in order | Primary CTA | Secondary CTA |
| --- | --- | --- | --- |
| `/` Home | MOURAD LABS playground hero with experiment counter → Latest 6 log entries → Active projects → Hardware (hidden until first build) → Spun out (hidden until first spin-out) → Footer | "Read the log" | "Browse the code ↗" (GitHub org) |
| `/log` | Header with entry count → Filters (Software, Design, Hardware; status) → Dated timeline cards → RSS link | Card link: "Open entry" | "Subscribe via RSS" |
| `/log/[slug]` | Title, date, status and tags → Two-line abstract → Live demo → Write-up → What we learned → Repo and related links → Previous and next entry | "Try the demo" (jumps to the demo) | "View the code ↗", "Next entry →" |
| `/projects` | Header → Status filter (Exploring, Active, Spun out, Archived) → Project grid | Card link: "Open project" | "Browse the code ↗" |
| `/projects/[slug]` | Name, status and one line → Demo or visual → Why it exists → How it works → Status and roadmap → How to contribute → Related log entries | "View on GitHub ↗" | "Talk to us about this" (for partners or spin-out interest) |
| `/hardware/[slug]` | Cropped product render → Spec sheet set as typography → Build log for this device → Files (if open hardware) | "Follow the build" | "Get the files ↗" |
| `/playground` | Grid of every live experiment, each expandable to full screen → How the playground is built | "Play" (per experiment) | "Read how it works" |
| `/about` | What Labs is → How a project becomes a company → Open-source stance and license → How to collaborate | "Get in touch" | "Browse the code ↗" |

## Playground letter ideas

| Letter | Experiment | Why it fits Mourad |
| --- | --- | --- |
| M | Light striations shader (the parent hero's background) | Ties Labs to the parent brand |
| O | Orbiting rings with real physics | Pure craft showcase |
| R | A robot arm solving inverse kinematics to follow the cursor | Previews Robotics |
| A | A live waveform | Data and signal work |
| D | A dithered 3D object | Rendering skill |
| L | An L-system plant that grows | Generative design |
| A | Cellular automaton | Systems thinking |
| B | A BIM wireframe of a room assembling | Previews Robotics |
| S | A string or cloth simulation | Physics and interaction |

## First log entries to write

- The research and inspiration agent that builds design inspo boards and routes work to coding models. A natural first Labs project.
- "How we built the Mourad sites": the monorepo, the 3D monogram and the letter playground.
- One entry per live playground letter (short, with the demo embedded).

Each entry follows one template: title, date, status, abstract, live demo, what we learned, repo link.

## Interaction and tech notes

- Entries are MDX. Demos are React components loaded with dynamic imports, so a heavy demo never slows the page around it.
- Each letter is its own small canvas that pauses when off-screen, keeping nine live scenes cheap.
- Repo data comes from the GitHub API at build time and refreshes daily.
- Generate an Open Graph image per entry automatically (`@vercel/og`), and publish an RSS feed.

## Launch checklist

- [ ] 5 working playground letters, each with a fallback still
- [ ] 3 published log entries
- [ ] 2 public repos with READMEs
- [ ] Project status system working (Exploring, Active, Spun out, Archived)
- [ ] RSS feed and per-entry Open Graph images
- [ ] Performance check with all 9 letters live on a mid-range phone
