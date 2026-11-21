# Claude Code skills in this repo

The skills live in `.claude/skills/`, so Claude Code loads them for anyone working in this repo. Every skill was copied from its official publisher's repository and its instructions were read before being added (22 Nov 2026). No hidden instructions or unexpected network calls were found. The one exception is Impeccable's launcher, described below.

## What's installed and when to use it

| Skill | Publisher | Use it for |
| --- | --- | --- |
| `impeccable` | Paul Bakaus | The design quality system: `/impeccable init` (PRODUCT.md), `shape`, `critique`, `audit`, `polish`, `animate`, `typeset`, `harden`, plus the finish review that writes DESIGN.md |
| `frontend-design` | Anthropic | Baseline design judgment for any UI work: typography, color, layout chosen on purpose |
| `emil-design-eng` | Emil Kowalski | Design-engineering taste, mostly for motion |
| `animate` | Emil Kowalski | Building one animation from scratch: purpose, property, curve, duration |
| `choreograph` | Emil Kowalski | Several elements moving together: hero entrance, staggers, sequences |
| `review-animations` | Emil Kowalski | A strict review gate for any motion code before it's accepted |
| `find-animation-opportunities` | Emil Kowalski | Read-only pass that proposes where motion belongs, and where it doesn't |
| `animation-performance` | Emil Kowalski | Staying in the frame budget: composite-only properties, jank diagnosis |
| `apple-design` | Emil Kowalski | Physical, interruptible motion, materials and depth, typography detail |
| `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-react`, `gsap-plugins`, `gsap-utils`, `gsap-performance` | GreenSock (official) | Correct GSAP usage, including `useGSAP` and cleanup in React/Next.js, ScrollTrigger and SplitText |
| `react-best-practices` | Vercel | React and Next.js performance rules |
| `react-view-transitions` | Vercel | Page and route transitions with the View Transitions API |
| `web-design-guidelines` | Vercel | Accessibility and UX audit. It fetches the latest rules from Vercel's GitHub each time it runs |

**Precedence:** the project's own docs (`CLAUDE.md`, `docs/plans/`, `docs/design/`) always win over any skill's default aesthetic. Several of these skills say so themselves (Impeccable: "The brief wins").

## Impeccable notes

- **The engine binary:** on first use, Impeccable's launcher (`.claude/skills/impeccable/scripts/impeccable`) downloads a small platform binary from `github.com/pbakaus/impeccable/releases`. It checks the binary against the SHA-256 digests pinned in `scripts/engine-checksums.txt` (engine 0.1.27) before running it. The binary goes in `scripts/bin/`, which is git-ignored. If the download is blocked, the skill falls back to reading PRODUCT.md and DESIGN.md directly.
- **On Windows:** without `sh`, Claude Code should call `scripts/impeccable.cmd`.
- **Context files:** Impeccable keeps product truth in `PRODUCT.md` and the visual system in `DESIGN.md` at the repo root. It writes DESIGN.md at the end of a build, from what was actually built. Create PRODUCT.md from `docs/plans/` with `/impeccable init`.
- **Sign-in:** it may suggest `npx impeccable login`. That's optional.
- **Hooks:** `/impeccable hooks on` runs its design detector after every UI file edit. It's off by default. Turn it on if you want continuous checks while building.

## Sources (pinned commits)

| Repository | Commit | License |
| --- | --- | --- |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | `b49177d32788f2dc585c42831d845dacf1ebed2c` | Apache-2.0 |
| [anthropics/skills](https://github.com/anthropics/skills) (`skills/frontend-design`) | `e4bb5d960d87126ff3b3a8af1a104b7db67560ba` | See `frontend-design/LICENSE.txt` |
| [emilkowalski/skill](https://github.com/emilkowalski/skill) | `64eb3deb9a5fbfa041faf783e0bc3fd635872e9c` | MIT |
| [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | `aed9cfd3277740755f6bfc1155c7aa645403b760` | MIT |
| [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | `5a37a6329fbad3666c3207392a6a7c0110e92efb` | MIT (per skill) |

## Updating a skill

Re-copy the folder from the source repo, read the diff of its SKILL.md and any scripts before committing, and update the commit hash above. Don't install skills from unofficial mirrors or aggregator sites.
