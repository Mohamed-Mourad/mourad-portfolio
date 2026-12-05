# 16 · Home v2: News, How we work, A line from the founder

> **Decision, 4 Dec 2026 (founder): Robotics is part of Labs.** Labs already does hardware, and the first robotics project starts in months. Mourad has two arms, Labs and Studio; `robotics.mourad.com` stays reserved. Where this file says three arms or Robotics, read Labs.

Status: **founder-directed rewrite, 4 Dec 2026.** It replaces the 3 Dec "chapters" draft of this file.
- **Supersedes:** `10-home-below-the-cards.md` sections 1–4 and `12-about.md` sections 2–4.
- **Unchanged:** the hero, the three arm cards and the works (`04`, `09`), and the footer (`11`).
- **Direction:** pinned (`seed: none (pinned)`), with the rule changes in section 1.
- **Prompt:** `prompts/11-home-v2.md`.

## The page, in order (the founder's structure)

1. **Hero**, with the three arm cards (unchanged)
2. **News:** the latest work from all three arms. The creative centrepiece (section 4.1)
3. **How we work:** an illustration of how the three arms relate, made with `diagram-design` and Hairline (section 4.2)
4. **A line from the founder:** one sentence of vision, signed (section 4.3)
5. **Footer** (unchanged, `11`)

**Removed from the home page:**
- the statement
- "How the arms connect" (replaced by section 4.2)
- "Latest from all three" in its v1 form (replaced by News)
- the founder note in its long form (moves to `/about`; the home page keeps one line of it)
- the team (dropped by the founder, 4 Dec 2026)

---

## 0. Why v1 failed (read this first)

The founder called v1 below the hero "the level of someone just starting web development". He was right. Each failure below is now a rule:

| v1 did | Why it failed | Rule now |
| --- | --- | --- |
| Showed no work: a paragraph, a flowchart and a letter | A studio's home page that shows nothing it made reads as having made nothing | **News leads with work.** Until real work is cleared, it shows **preview placeholders** (section 2), which never reach production |
| Drew the arms as a node-and-arrow chart | It was broken: hand-typed coordinates, lines touching no node, a lopsided "^", 6 px dots as nodes, 40 px labels over 1 px hairlines, captions split and aligned three ways. It also looked like a default Mermaid export, not this site | **How we work is an illustration, not a flowchart.** It is drawn in the site's own line language with Hairline and `diagram-design`, and it passes section 5. Geometry is computed, never typed |
| Followed "The One Left Edge Rule": everything left-aligned, "with open wall to its right" | 40–60% of every section was empty black at 1440 px | **Use the measure** (section 1) |
| "No rules, no boxes, no cards"; light only in the hero and footer | The hero's material vanished for 2,000 px | **The light returns at every section** (the section band). Plates and hairline rules are allowed |
| Put the same diagram and note on `/` and `/about` | Repetition reads as having little to say | **Nothing is repeated across pages** |
| Gave the hero 7 versions and the rest one pass | Taste went into the hero only | Every section gets the **shelf test** (section 7) and is built as two variants where the spec says so |

---

## 1. Layout system for everything below the cards

These rules replace "The One Left Edge Rule", "no rules, no boxes, no cards" and "one hairline per page".

- **Measure and grid.** The hero's measure (`min(1312px, 50svh × 3.5434)` plus gutters) holds a grid:
  - ≥ 1280 px: 12 columns, 24 px gap, 64 px gutters
  - 1024–1279 px: 12 columns, 24 px gap, 40 px gutters
  - 700–1023 px: 8 columns, 20 px gap, 32 px gutters
  - < 700 px: 4 columns, 16 px gap, 24 px gutters
- **Use the measure.** Every section is a composition across the grid. No text block stands alone beside an empty half of the screen.
- **Rhythm.**
  - Between sections: 192 px (≥ 1280), 160 px (1024–1279), 128 px (700–1023), 96 px (< 700).
  - Header to content: 64 px (40 px on a phone).
- **Surfaces.** Shell Black (`bg-1`) plates with square corners, like the arm cards. No radius, shadow or blur.
- **Hairline rules.** 1 px `--rule` lines are allowed in lists, rulers and illustrations.
- **Accent.** The Paper Light Rule and The No Text on Accent Rule still hold. An arm's accent appears as its 6 px dot, in the illustration where it means that arm, and in focus and press states.

### The section band (the light returns)

Each of the three sections opens under a full-bleed strip of the bars of light:
- **Height:** 128 px at ≥ 1024 px, 96 px from 700 to 1023 px, 72 px below 700 px.
- **Light:** the columns fall from the strip's top edge toward the section title, fading to nothing just above it, at the Field Cap (0.13). This mirrors the shafts that fall from the name.
- **Rendering:** static CSS reusing `WORDMARK_STEMS`, `--bar-line` and `--bar-period`, like the footer's rising columns. Lamp Paper only. No motion.

### The section header

- **Left (columns 1–8):**
  - First line: the section number in Geist Mono 0.8125rem Soft Ink ("01", "02", "03").
  - The title: Instrument Serif 400, `clamp(2.5rem, 1.4rem + 3.6vw, 4.5rem)`, line-height 1, tracking -0.02em, one italic word.
  - One line in Geist 1.0625rem, Soft Ink, at most 48ch.
- **Right (columns 9–12):** bottom-aligned. Holds the section's controls or link, if it has any (News: the arm filter).
- **Below 700 px:** everything stacks.

---

## 2. Preview placeholders (founder decision, 3 Dec 2026)

The founder wants to see the page with work in it before anything real is wired in.

**The switch.** `MOURAD_PREVIEW_PLACEHOLDERS=1`, read server-side in `@mourad/content`. It is on in `pnpm dev` and Vercel previews, and never on in production.

**The guard.**
- `next build` fails if the flag is set with `VERCEL_ENV=production` or `MOURAD_INDEXABLE=1`.
- Any `placeholder: true` item that reaches a production render throws.
- Unit tests cover both.

**Where they live.**
- `packages/content/placeholders/news.ts`, on the **same zod schemas** as real content, plus `placeholder: true`.
- The query is `news()`.
- Real items come first. Placeholders fill only up to the count the layout needs, and only with the flag on.
- Without the flag, a section with no real content is **hidden**.

**How they are marked.**
- Every element rendered from a placeholder gets `data-placeholder="<label>"` and a `{/* PLACEHOLDER */}` comment.
- The development `PlaceholderBadge` counts them.
- Nothing on the page tags them.

**Placeholder images are the site's own material.**
- `PlaceholderPlate` (in `packages/ui`) is a Shell Black plate at the slot's exact aspect ratio, filled with low-intensity bars of light.
- A one-line brief sits in the bottom-left corner, in Geist Mono 0.75rem Quiet Ink. Example: "Product UI, 4:3, real screenshot".
- Never fake UI, and never generated or stock imagery.

### Placeholder news (use exactly this)

The Labs items are the founder's own projects. Whether they move under Labs is **his pending decision**. The Studio items are **fictional and unidentifiable**: no real client, no NDA work, nothing resembling Auction AI or any current client. The Robotics items are concept work only.

| # | Arm | Date | Kind | Title | Line | Plate brief |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Labs | 28 Nov 2026 | Release | DesignSpec | Teaches coding agents a product's design rules once, so every screen they build stays consistent. | "Product UI, the DesignSpec web app" |
| 2 | Studio | 20 Nov 2026 | Case study | An ordering and loyalty platform for a regional F&B group | One system for ordering, loyalty and branch operations, replacing three vendors. | "Product UI over a photographic backdrop" |
| 3 | Robotics | 14 Nov 2026 | Concept | Wall scan, first test | Scanning a gypsum test panel and comparing it with its drawing. | "Concept: point cloud of a wall panel" |
| 4 | Labs | 2 Nov 2026 | Open source | leakproof | Purged and embargoed walk-forward splits, a write-once test ledger and an audit suite, for trading research. | "Code or chart, real" |
| 5 | Studio | 24 Oct 2026 | Case study | An operations and invoicing system for a distributor | Orders, stock and invoices in one place, filed to the tax authority automatically. | "Dashboard UI over a textured backdrop" |
| 6 | Robotics | 10 Oct 2026 | Concept | Finishing-pass planner | Planning trowel passes across a flat wall, in simulation. | "Concept: pass plan over a wall elevation" |

All the dates above are placeholder dates.

--- | --- | --- | --- | --- |
| 1 | Mohamed Mourad | Founder | Labs, Studio, Robotics | "Portrait, 3:4, side-lit on a dark ground" |
| 2 | Name Surname | Role | Studio | same |
| 3 | Name Surname | Role | Labs | same |
| 4 | Name Surname | Role | Robotics | same |

Only the founder's name is real. The other rows say literally "Name Surname" and "Role". **Never invent people.**

---

## 3. Shared machinery: the engraving pipeline

The News plates share one idea. **Every image in News is engraved in the bars of light at rest, and develops into the real image when it is attended to** (hover, focus or tap).

- **Why:** screenshots, renders and photos from three arms would never match. Engraved, they all read as one material, the same material as the name and the works. "The work is the only light" carries through the whole page.
- **Build-time engraving:**
  - A script `scripts/engrave/engrave.mjs` turns each source image into a tone mask.
  - It runs that mask through `@mourad/render`'s lines pass (ground variant, weight mode, the page's bar period, the same settings as the works stills), and writes still images at 1× and 2× in AVIF and WebP, next to the original.
  - Reuse `scripts/works/stills.mjs`'s harness. No runtime WebGL is needed for this.
  - **As built (5 Dec 2026):** `node scripts/engrave/engrave.mjs [folder]` engraves every image under `apps/mourad/public/news/` into `<name>.engraved.avif` and `.webp`, at the source's size. The News images are 2× captures, so that one size is the 2× still and the period is 3.5 px. The tile serves the AVIF with WebP as fallback.
    - The tone is each pixel's distance from the image's median luminance, not its brightness. A white app screen would otherwise engrave as one solid rectangle of bars ("don't box the light"). Measured this way, the ground of any screenshot, light or dark, falls dark, and its type, controls and pictures carry the light.
    - The bars are the wordmark's: paper ink on the tile's ground (`--bg-1`), half-width 0.25 of the period.
    - Re-run the script after adding or replacing a News image.
- **Develop on attention:**
  - On hover (fine pointers) or keyboard focus, the real image fades in over the engraving: opacity only, 400 ms in and 240 ms out on `--ease-out`. Light changes; nothing moves or scales.
  - On touch, the first tap develops the image and the link sits on the title.
  - Under reduced motion or Stop motion the swap is instant.
- **Test it** with an image that exists today, such as a capture of the built hero. In preview, plates are `PlaceholderPlate`s and have nothing to develop, and that is fine.

---

## 4. The sections

### 4.1 Section 01: News (get creative here)

**Header:**
- Title: "What's *new*" (placeholder).
- Line: "The latest from Labs, Studio and Robotics."
- **Arm filter**, right-aligned: four toggle buttons in Geist Mono 0.8125rem: All, Labs, Studio, Robotics.
  - Each arm button has its 6 px dot.
  - `aria-pressed` marks the active button.
  - Each is at least 44 px tall.
  - Filtering is client-side, with a short opacity crossfade. Without JavaScript, everything shows.

**The founder chose the index (4 Dec 2026).** The light table was built, compared and removed.

#### The ruler

- **Placement:** across the full measure, above the index. It reads like the list: **now at the left, back in time to the right.**
- **Axis:** "Now" (the build date) sits at the left end. Month boundaries are short ticks below a hairline axis.
- **Month labels:** each month is named in Geist Mono 0.75rem Soft Ink, at the right of its own stretch, and only where the stretch is at least 8% of the width. The oldest month carries the year.
- **Items:** each is a 16 px stem topped by its arm's dot, at its exact date. **The previewed item's stem is lit** (Warm Paper Ink) and its date ("2 Nov") shows above the dot.
- **Filtering:** with an arm filter on, the other arms' stems stay at 25% opacity, so time stays to scale.
- **Phones:** the ruler stays; it fits in 342 px.

#### The index and its preview (the bento)

**The list** fills columns 1–7, in rows separated by hairline rules. Each row is one link: date | title | arm dot and name | → (internal: each row opens its article at `/work/<slug>`).
- **Titles** are Instrument Serif 1.75rem. They rest in Soft Ink; the previewed row's title is lit in Warm Paper Ink and its top rule brightens.
- **Hover** underlines the title, and the arrow nudges.
- **Below 1280 px** the rows are compact: the date and arm on one mono line, the title under it.

**The preview** fills columns 8–12 and is sticky at 96 px from the top. It shows one item at a time: a **bento of that item's tiles**, then a caption (arm · kind · date in mono, and the summary).
- **What moves it:** pointing at a row or focusing it moves the preview there. It **stays** on that item until another row is chosen, so it never flickers back as the pointer crosses the gaps.
- **At rest:** the newest item (or the newest left after filtering) is previewed.
- **Without JavaScript:** the newest item's preview shows.

**Tiles** come from the item's `tiles` (3 to 5; the first is always an image and always the largest cell). Image tiles are screenshots or renders. Feature tiles are one sentence in Instrument Serif under a small "• Feature" label, at most 90 characters.

**The grid** is six columns of square cells, five rows, with an 8 px gap. The tiles are laid out by count:

| Count | Areas |
| --- | --- |
| 5 | `a a a a b b / a a a a b b / a a a a c c / d d e e e e / d d e e e e` |
| 4 | `a a a a b b` ×3 / `c c c d d d` ×2 |
| 3 | `a a a a a a` ×3 / `b b b c c c` ×2 |

Placeholder content puts the feature tile second, so it lands in the tall cell at the right.

**When the preview is narrower than 480 px** (windows from 1024 to about 1360 px): the first image spans the top, the next two tiles sit side by side below it, and the last two wait for a wider preview.

**Changing items:**
- The old bento fades out over 200 ms.
- The new one's tiles light one after another, 50 ms apart.
- Each image tile then **develops**: its engraved still turns into the real image 320 ms later. A placeholder plate's light rises instead.
- Opacity only; nothing moves.
- With reduced motion or Stop motion, the preview changes at once.

**Layout by width:**
- **700–1023 px:** list in columns 1–4, preview in columns 5–8, no summary in the caption.
- **Below 700 px:** no preview. Each row carries its first image at 16:9 above its date, arm and title, and every title is Warm Paper Ink.

**Placeholder tiles** (preview builds only) are in `packages/content/placeholders/news.ts`: five per item, each image tile with a brief of what the real screenshot must show.

#### Real items (founder, 5 Dec 2026)

- **What's in.** Five projects, in `packages/content/news/<slug>.mdx`:
  - Studio: Dawy and Gahez. Both began as product explorations in Labs and grew into running products.
  - Labs: DesignSpec, Wasit, and walkforward and leakproof trader.
  - Petrotec stays out for now. The briefs behind the items are in `docs/news/sources/`.
- **Up to 10 items.** News shows every real item from 3 to 10, newest first, and is hidden below 3. This replaces "6, otherwise 3". Preview builds still top up to 6 with placeholders.
- **Dates are start dates.** Each item's `date` is the day the project began (its first commit, or the spec date when there is no code). The projects are ongoing, so a start date stays true. Wherever a date shows, it is labelled:
  - The row shows the month and year, for example "Nov 2026". Screen readers hear "Started" first.
  - The caption reads "Case study · Started Nov 2026".
  - The lit stem on the ruler reads "Started Nov", pinned inward near the ruler's ends.
  - On phones the ruler names only "Now" and its oldest month (for example "May 2026"); the month ticks between stay. Seven months of names don't fit in 342 px.
- **Articles live at `/work/<slug>`** on mourad.com, so `href` is a site path. The page gets its own spec in this folder before it is built.
- **Kinds.** "Prototype" is added for working software that hasn't launched (Wasit).
- **Screenshots** go in `apps/mourad/public/news/<slug>/` at 2×, in the tile's shape. They are English by default, with one Arabic (RTL) tile where the product has Arabic.

- **"See all work →"** is **not built yet**. It needs a destination, the arm sites or a `/news` page, and the founder decides.
- **The filter** shows each arm's count as a superscript (basement's nav counts). An arm with no items has no button. The chosen arm is Warm Paper Ink with a 1 px Lamp Paper line under it.

### 4.2 Section 02: How we work (built 4 Dec 2026)

> **Superseded the same day:** the figure is now the cutaway drawing of the two rooms. As built: `17-how-we-work-image.md`, "As built". The commission steps below are unchanged.

**Header:** "How we *work*", with the line "One team, three arms, and what moves between them." (placeholder).

**The figure and its key.**
- **Layout:** the figure fills columns 1–7, on a plate: a 5:4 box with a 1 px `--rule` frame and its read-out in the top-right corner (Geist Mono 0.75rem Soft Ink), as on Hairline's bench. The key fills columns 9–12.
- **The figure** is drawn with Hairline (`hairline-create`) and is **wordless and monochrome**, by Hairline's rules 04 and 10:
  - plates are filled with Wall Black
  - the one bright stroke is Lamp Paper
  - everything else is quiet greys
- **The key** carries the words and the colours. It has one row per arm, in Hairline's tour order (Labs, Studio, Robotics). Each row is a button:
  - the arm's dot and name in Instrument Serif 2rem (Robotics with its Concept tag)
  - its role in Geist
  - what it passes on in Geist Mono ("Tools and ideas → Studio, Robotics", "Revenue → Labs")
- **Linked both ways:**
  - pointing at or focusing a key row points the figure at that arm (an unseen pointer at the figure's tour stop)
  - whatever the figure reads out ("studio", "labs → studio") lights the matching rows: their names turn Warm Paper Ink and their top rules brighten
- **Chosen: Platforms, with square corners** (founder, 4 Dec 2026). Hairline's rule 09 rounds every corner and draws only a silhouette and a crease; here every solid is a sharp box, because the site's corners are square. Its silhouette is bright, and only its three near edges are drawn inside it, dim (the two top-front edges and the front corner). Every other Hairline rule still holds, and so do its checks. The relay and the workshop stay in preview (`?how=`) until they are removed.
- **Three concepts were built for the choice:** In preview builds `?how=relay`, `?how=platforms` or `?how=workshop` switches between them; the default is the relay.
  - **Relay:** one belt through three stations. The pointer, moved along it, pushes the work near it on towards the next station, falling off with distance; past Studio, a token rides the return rail back to Labs.
  - **Platforms:** three plinths in a triangle, belts from Labs to Studio and Robotics, and a rail back from Studio. Picking a plinth lifts it, runs its belt and, for Studio, sends the token home.
  - **Workshop:** one room cut away, three zones on its floor, with markings between them. Picking a zone lifts it; the other two follow a little, later the further they are.
- **Hairline's checks:** each figure passes the skill's validator and its look (frame, read-out, console, flicker, the answer visible at 240 px). Run `look.mjs` again after any change (`packages/figures/README.md`).
- **Motion:**
  - The module loads when the section is within 600 px of the viewport.
  - The first time the figure is 60% in view with motion playing, it walks its tour once (Labs, Studio, Robotics, then rest). It never loops.
  - Stop motion and reduced motion land every spring and tween at once (`setStill`).
- **Without JavaScript:** the key still states every relation, and the plate stays empty. A pre-rendered rest still for that case is a follow-up.
- **Layout by width:**
  - **700–1023 px:** the figure goes full width and the key becomes three columns under it.
  - **Phones:** one column.

**How a Studio commission works** (`diagram-design`, type Steps).
- **Layout:** 128 px under the figure. A heading in Instrument Serif 2rem, and the secondary pill "Start a project ↗" at the right.
- **The steps:** four, on one rail, because the order is the claim:
  - 01 Brief
  - 02 Proposal (the focal step)
  - 03 Build
  - 04 Launch
- **Each step:**
  - its number (mono) and a 1 px guide down to its rail segment
  - the title in Instrument Serif 1.75rem
  - one sentence in Soft Ink
- **The rail:** segments alternate between 5% and 9% ink. The focal segment has Studio Coral rules and a 12% coral tint, and its number and title are lit. No arrows; the rail is the order.
- **Copy is PLACEHOLDER:** no prices and no durations until the founder sets his terms.
- **Layout by width:**
  - **700–1023 px:** two by two.
  - **Phones:** the rail turns and runs down the left, a segment beside each step.

### 4.3 Section 03: A line from the founder

> **Built 4 Dec 2026** (`apps/mourad/app/_founder/`), as below, with two small changes. The section shows its number, 03, in mono like 01 and 02, so the three read as one sequence. The signature reads "Mohamed Mourad · Founder · ● Cairo 05:36": the clock already names Cairo, so "Founder, Cairo" would say it twice. The line is option 1, still placeholder: it fits two lines at 1440 px and three at 390 px.

One sentence of vision, given the whole stage. It closes the page before the footer (Anthropic's sans-claim-into-serif register, at Locomotive's scale).

- **Layout:**
  - The sentence spans columns 1–11 at ≥ 1024 px, set in Instrument Serif 400, `clamp(2.5rem, 1.2rem + 4.4vw, 5.5rem)`, line-height 1.02, tracking -0.02em, `text-wrap: balance`, Warm Paper Ink.
  - It has one italic word.
  - At most 2 lines at 1440 px and at most 5 at 390 px. If the copy runs longer, shorten the copy, never the type.
- **Signature,** 40 px under it and aligned to the sentence's left edge:
  - "Mohamed Mourad" in Geist Mono 0.8125rem Warm Paper Ink
  - "Founder, Cairo" in Soft Ink
  - the Cairo clock (the existing component)
- **The light:** this section's band is taller than the others (192 px at ≥ 1024 px, 128 px below), so the light falls onto the sentence as it falls onto the name in the hero. The page's last words before the footer are lit the same way as its first.
- **No quote marks, no box, no portrait.**
- **Motion:** the section reveal only (`10` section 5). No per-word or per-letter animation.
- **Semantics:** a `figure` holding a `blockquote` and a `figcaption` for the signature. The section's `h2`, "A note from the founder", is visually hidden.
- **Copy:** placeholder until the founder writes or picks it. Build with option 1, and show all three to him at the stop point:
  1. "We build the tools, the products and, one day, the *machines*."
  2. "Explore in the open, build for others, and keep the hardest problem for *ourselves*."
  3. "Good work should be finished before anyone has to *ask*."

---

## 5. Illustration, diagram and chart checks (all must pass)

These apply to the How we work illustration, News's ruler, and any future diagram or chart.

**Geometry**
1. **Computed, never typed.** Coordinates come from data, exported figure ports or measured layout. A hand-typed endpoint is a failure.
2. **Every path meets its ends.** Each conveyor and line starts and ends on its element's boundary or port, within 0.5 px. A Playwright test checks this at 1440, 1024 and 390.

**Nodes, labels and lines**
3. **Nodes are shapes.** A node is a platform, plate or figure. A dot can mark a node; it cannot be one.
4. **Labels are single-line and consistent.** Each label is on one line, on a consistent side, with consistent alignment.
5. **Weights form a hierarchy.** Lines are at least 1 px at 1×, and any arrowhead is at least 8 px across. Labels never outweigh the drawing by more than one type step.

**Composition**
6. **Balanced in the measure.** No empty half.
7. **The site's language.** Lamp Paper on Wall Black or Shell Black, Geist Mono labels and Instrument Serif names. An accent appears only where it means its arm. The skills' default skins (light paper, rust, DM Sans) never show.
8. **Phone designed, not shrunk.**

**Accessibility and evidence**
9. **Accessible.** The drawing is `aria-hidden`, and the same information exists as text.
10. **Evidence.** The review log holds 2× crops at 1440 and 390 and the `diagram-design` taste-gate verdict.

---

## 6. Footer

Unchanged (`11`).

---

## 7. The shelf test (a review gate before the founder sees anything)

For each section, place a 1440 px capture beside the named inspo screenshots in one image, saved to `docs/design/mourad-com/screens/v2/`:

| Section | Compare with |
| --- | --- |
| News | `15-locomotive-hero.jpg`, `13-physical-intelligence-home.jpg`, `04b-basement-clients.jpg` |
| How we work | `18-ink-and-switch-hero.jpg`, `09-teenage-engineering-hero.jpg`, `05-activetheory-hero.jpg` |
| A line from the founder | `07-anthropic-hero.jpg`, `15-locomotive-hero.jpg`, `16-immersive-garden-hero.jpg` |

**The question:** would this section look out of place on that site?
- If yes, it is not done: name what is weaker (type, spacing, density, material, finish), fix it and capture again.
- Record each verdict in `review-home-v2.md`.

Lighthouse, contrast and keyboard checks still run. They prove compliance, not quality.

---

## 8. /about (changes)

`/about` must not repeat the home page. In order:

1. **Opening statement** (unchanged).
2. **What we believe:** an editorial list.
   - one principle per row, separated by hairline rules
   - the mono index in columns 1–2
   - the claim in Instrument Serif 2.25rem, columns 3–8
   - the sentence in Soft Ink, columns 9–12
3. **Founder note:** the long version (placeholder). Signature block in columns 1–3, the note in columns 5–12.
4. **Where we work:** unchanged.

The old diagram and the arm-links sentence are removed. How we work lives on the home page only. The founder note on `/about` is the long version; it must not open with the same sentence as the home page's line.

---

## 9. Motion summary

Light changes; objects don't move.

**New motion:**
- the develop crossfades
- the filter crossfade
- the ruler's stem and date lighting up
- How we work's single cycle and hover lighting
- section reveals as in `10` section 5

**Everything:**
- has a reduced-motion still
- joins Stop motion
- pauses off screen

**Nothing loops on a resting page.**
