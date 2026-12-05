# 12 · /about

Status: specced for prompt 10. Direction pinned; `seed: none (pinned)`. Layout: the compact masthead and the footer (`11`).

**Job:** for the visitor who wants more than the home page: what Mourad believes and how the arms work together. Primary CTA "Start a project" (→ `https://studio.mourad.com` ↗, the primary pill). Secondary "See open roles" (→ `/careers`) only when roles exist.

## Sections, in order

1. **Opening statement** (`h1`): Instrument Serif 400, `clamp(2.75rem, 1.6rem + 4vw, 5rem)`, line-height 1.02, max 16em, one italic word. **Placeholder:** "One team that builds in the *open*, for clients, and for building sites." Under it, 32 px down, the primary CTA "Start a project ↗".
   - *Why that wording:* each clause is one arm (Labs, Studio, Robotics) and nothing in it is a claim beyond `PRODUCT.md`.
2. **What we believe** (`h2`, visible): four principles from `PRODUCT.md`'s Product Principles, rewritten for a visitor. Each is a bold sans claim (Geist 600, 1.25rem, Warm Paper Ink) plus one serif sentence (Instrument Serif 1.25rem, Soft Ink). **Placeholders:**
   1. **Restraint is the proof.** We would rather show finish than make claims.
   2. **Only true things.** If we have not done it, measured it or shipped it, it is not on the page.
   3. **Finished at first paint.** Whatever we make works before the spectacle loads.
   4. **Exploration pays forward.** What Labs learns in the open becomes what Studio and Robotics build.
   - Layout: a two-column grid at ≥ 1024 px (two principles per row, 48 px gap), one column below. Numbered in Geist Mono (01–04, Soft Ink) above each claim: these numbers are an order, not a statistic.
3. **The three arms and how work moves between them** (`h2`): the diagram from `10`, section 2, unchanged, followed by the three arms as plain links in a sentence ("Labs ↗, Studio ↗, Robotics ↗").
4. **Founder note:** the note from `10`, section 4, unchanged (one source: `app/_home/founder-note.tsx`).
5. **Where we work** (`h2`, visible "Where we work"): "Cairo" in Instrument Serif 2.5rem, and the live clock again (the same `CairoClock`, Geist Mono). One sentence in Geist Soft Ink: "We work from Cairo with clients wherever they are." **Placeholder** (the second clause is a claim the founder confirms).
   - Then the cutaway of the two rooms and its key (`app/_sections/Rooms.tsx`, spec 17's "As built"), moved here from the home page's How we work (founder, 5 Dec 2026). **To confirm with the founder:** the drawing shows a 3D printer, a robot arm and a small wheeled robot in Labs; whatever isn't real yet is a claim by picture, and is redrawn or relabelled.
6. **Footer.**

## Layout and widths

Measure, gutters and section rhythm as the home page (`10`). At 390 everything is one column; the statement at 2.75rem.

## Motion

Section reveals as the home page (`10`, section 5). The diagram's light travels once on first view. Reduced motion and stored Stop: all in place.

## Accessibility

One `h1`; each section an `h2`. The CTA's ↗ is `aria-hidden`; its name is "Start a project (opens studio.mourad.com)". Metadata: title "About · Mourad", description from true statements only (`15`).
