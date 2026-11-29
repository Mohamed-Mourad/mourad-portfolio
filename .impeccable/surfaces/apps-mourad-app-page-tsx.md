---
version: 1
slug: "apps-mourad-app-page-tsx"
primary_target: "apps/mourad/app/page.tsx"
related_targets: []
---

# Surface brief: mourad.com home, hero and arm cards

Full specs: `docs/design/mourad-com/01-design-spec.md`, `02-motion-spec.md`, `03-hero-build-plan.md`.

## Scope and mode

- Route `/` on mourad.com: the navigation, the hero, and the three arm cards. Nothing below the cards.
- Visitor mode: Persuade.

## Audience, job, action

- Senior hires, partners, large clients and investors who heard the name and want to know whether Mourad is real.
- Action: click into Labs, Studio or Robotics. The three cards are the only call to action. The hero has no button.
- Proof on hand: none that can be shown. Every card visual is a labeled placeholder. The craft of the page is the proof.
- Constraints: no invented numbers, static first paint with WebGL layered after, LCP under 2.0 s, under 200 KB of JavaScript before WebGL, reduced-motion equivalent for everything, WCAG AA.

## Direction contract

THESIS: The name is the window. "Mourad" is cut through a dark wall at the scale of a masthead, and the only light on the page comes through its letters and falls down the page onto everything else. The page refuses the category default of a centered headline, a paragraph and two buttons over a mesh gradient, and it refuses the logo-in-the-middle hero.

OWN-WORLD: A near-black wall (#0c0c0d). Five letters of paper-white light made of fine vertical striations, never a smooth gradient, with shafts of the same light falling from them. Warm paper ink (#ecebe6). Three arm accents that exist only as dots at rest, and as a border of small grid cells around a card while that arm is awake. Editorial serif for the name and the statement, mono for facts, a grotesk for the sentence nav.

STORY: The visitor reads the name first, because it is the largest and brightest thing. Under it, a dateline tells them where and when: Cairo, now. One sentence says what Mourad is. Three doors stand in the falling light, each named for an arm in type, with the light running through its foot. They point at one, a grid of small cells wakes around it in that arm's color and the light in that card warms toward it, and they enter. The name's own light stays paper-white throughout.

FIRST VIEWPORT: The wordmark spans the full content width at the top, about 450 px tall at 1440. Directly under it, one row: the sentence "Labs, Studio, Robotics, About" at the left, the Cairo clock and the Contact pill at the right, closed by one hairline. Under that, the headline at the left on one line with the mono subline at the right. Three square-cornered, type-led cards peek from the bottom edge, aligned on one grid. The primary action is the cards.

FORM: Backlit wordmark over vertical striations with three cards peeking from the bottom edge, arranged as a masthead. seed: none (pinned). Pinned by: "The Mourad mark as a 3D object, lit from behind like Vercel's triangle, over vertical light striations like FluxEdit's background." and "Three cards peek up from the bottom edge of the hero, following FluxEdit's layout." (docs/plans/01-mourad.com.md); "All three accents, used sparingly | Backlit monogram, vertical light striations" (docs/plans/00-overview.md); "treat the direction as pinned whole: skip the structure roll and concept tournament" (CLAUDE.md); "the logo will just be the name in a fitting professional font" and "don't copy vercel. come up with a creative layout." (founder, 22 Nov 2026). Signature interaction: pointing at a card wakes a contribution-grid border around it in that arm's accent; the name's bars of light brighten and thicken near the pointer. Motion grammar: light changes, objects barely move.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved decisions

- The wordmark typeface (Instrument Serif) is provisional until the founder signs off.
- The headline is placeholder copy: "One team. Three ways to build."
