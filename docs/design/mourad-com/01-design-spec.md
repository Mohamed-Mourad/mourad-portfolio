# mourad.com — design spec (hero and arm cards)

Status: **approved direction, revision 2** (22 Nov 2026).
Scope: the navigation, the hero, and the three arm cards. Nothing below the cards.

**What changed in revision 2** (founder's review of revision 1):

- The logo is the name "Mourad" set in type. There is no monogram and no GLB. The hero object is therefore the **wordmark itself**.
- The centered headline-over-object composition was rejected as traditional and too close to Vercel. The layout is now a **masthead**: the name at the top at full width, the navigation as its dateline, the statement under it, the cards at the foot.
- Confirmed: the nav sentence in Geist Sans; cards continue below the fold; accents as dots and gels at rest; the subline wording; ↗ on card links; TypeScript may be pinned to 6.0.x.

**Skills that informed this file**

| Skill | What it contributed |
| --- | --- |
| `frontend-design` | The two-pass process (token plan, then a review against generic defaults, section 9), ASCII wireframes, line-length rules, "spend boldness in one place" |
| `impeccable` `shape` | The surface brief structure (section 1) |
| `impeccable` new-work, pinned mode | The direction contract with `seed: none (pinned)`. The structure roll and the concept tournament were skipped because `CLAUDE.md` pins the direction whole |
| `impeccable` `typeset` | Role-based type mapping, light-on-dark compensation, `text-wrap` rules, fallback metrics |
| `impeccable` `layout` | The spatial thesis, the 4-unit spacing scale, structural responsive behavior |
| `apple-design` | Size-specific tracking, material and depth for the cut-out letters |

Where a skill's default taste disagrees with `docs/plans/`, the plans win. Those cases are listed in section 9.

---

## 1. Surface brief

- **Surface:** `/` on mourad.com, first viewport plus the arm cards. Visitor mode: **Persuade**.
- **Who arrives:** senior hires, partners, large clients and investors who heard the name and want to know whether Mourad is real. They judge in seconds.
- **What they must do:** click into Labs, Studio or Robotics. The three cards are the only call to action. The hero has no button.
- **What they must believe:** this is one senior team that finishes things.
- **Proof available today:** none that can be shown (see `PRODUCT.md`, "Evidence on Hand"). The craft of the page is the proof. Every card visual is a labeled placeholder.
- **Would feel wrong even if polished:** an invented stat, a loader, a hero that needs WebGL to look finished, effects that compete with the name.

### Direction contract

The canonical copy lives in the Impeccable surface brief for `apps/mourad/app/page.tsx` (under `.impeccable/surfaces/`). It must never be copied into app source or anything the browser receives.

**THESIS.** The name is the window. "Mourad" is cut through a dark wall at the scale of a masthead, and the only light on the page comes through its letters and falls down the page onto everything else. The page refuses the category default of a centered headline, a paragraph and two buttons over a mesh gradient, and it refuses the logo-in-the-middle hero.

**OWN-WORLD.** A near-black wall (`#0c0c0d`). Five letters of paper-white light made of fine vertical striations, never a smooth gradient, with shafts of the same light falling from them. Warm paper ink (`#ecebe6`). Three arm accents that exist only as dots, as gels where the shafts reach the cards, and as the fill of a card under the pointer. Editorial serif for the name and the statement, mono for facts, a grotesk for the sentence nav.

**STORY.** The visitor reads the name first, because it is the largest and brightest thing. Under it, a dateline tells them where and when: Cairo, now. One sentence says what Mourad is. Three cards stand in the falling light, each named for an arm. They point at one, the light in the name takes that arm's color, and they enter.

**FIRST VIEWPORT.** The wordmark spans the full content width at the top, about 450 px tall at 1440. Directly under it, one row: the sentence "Labs, Studio, Robotics, About" at the left, the Cairo clock and the Contact pill at the right, closed by one hairline. Under that, the headline at the left on one line with the mono subline at the right. Three cards peek from the bottom edge; the third is rotated 5°. The primary action is the cards.

**FORM.** Backlit wordmark over vertical striations with three cards peeking from the bottom edge, arranged as a masthead. `seed: none (pinned)`. Pinned by:

- `docs/plans/01-mourad.com.md`: "The Mourad mark as a 3D object, lit from behind like Vercel's triangle, over vertical light striations like FluxEdit's background."
- `docs/plans/01-mourad.com.md`: "Three cards peek up from the bottom edge of the hero, following FluxEdit's layout."
- `docs/plans/00-overview.md`: "mourad.com | All three accents, used sparingly | Backlit monogram, vertical light striations".
- `CLAUDE.md`: "treat the direction as pinned whole: skip the structure roll and concept tournament".
- The founder, 22 Nov 2026: "the logo will just be the name in a fitting professional font" and "don't copy vercel. come up with a creative layout."

Signature interaction: pointing at a card tints the light in the name with that arm's accent. Motion grammar: light changes, objects barely move (see `02-motion-spec.md`).

**FINISH.** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

---

## 2. Theme and color

### Dark-first, and why

Physical scene: a person at a desk or on a phone, opening a link someone sent them, with one question: is this real? The page answers with a name lit from behind in a dark room.

Backlighting only works against darkness. Light needs somewhere to fall off. Five of the six hero references that matter here are near-black (Vercel 08, Raycast 17, Active Theory 05, Locomotive 15, FluxEdit 01). The paper neutral (`#f4f4f1`) stays in the system for the Contact pill's hover state and for later sections such as the statement.

mourad.com ships dark only in this build. There is no light theme toggle.

### Tokens

| Token | Value | Role |
| --- | --- | --- |
| `--bg-0` | `#0c0c0d` | Page ground, the wall |
| `--bg-1` | `#121212` | Card shell at rest |
| `--bg-2` | `#161618` | Card inner panel |
| `--rule` | `#26262a` | Decorative hairlines only (not a control boundary) |
| `--border-control` | `#6f6e69` | 1 px border of the Contact pill |
| `--ink` | `#ecebe6` | Headline, nav, card names |
| `--ink-soft` | `#b9b8b2` | The mono subline, which sits in the falling light |
| `--ink-quiet` | `#8f8e88` | Clock label, placeholder tags, commas in the nav. Flat grounds only |
| `--paper` | `#f4f4f1` | Contact pill hover fill, the light's core color, `::selection` |
| `--black` | `#0c0c0d` | Text on paper |
| `--labs` | `#2f6bff` | Labs accent |
| `--studio` | `#ff6a4d` | Studio accent |
| `--robotics` | `#ffd21f` | Robotics accent |
| `--field-cap` | `#3a3a3c` | Not a token in code and not a paint color: the brightest the falling light may get underneath any text. The shader clamps at 0.17 of paper over the wall (about `#333336`); the still's shafts are a layer at 0.13 opacity, 0.2 below 1024 px (about `#3a3a3a`) |

Neutral and accent values are the starting values from `docs/plans/00-overview.md` and the type specimen. `--ink-soft`, `--border-control` and `--field-cap` are new and derived for contrast.

### Contrast (WCAG 2.x ratios, computed)

| Text | Ground | Ratio | Passes |
| --- | --- | --- | --- |
| `--ink` | `--bg-0` | 16.38 | AA, AAA |
| `--ink` | `--bg-1` | 15.69 | AA, AAA |
| `--ink` | `--bg-2` | 15.14 | AA, AAA |
| `--ink` | `--field-cap` (text in the falling light, worst case) | 9.5 | AA, AAA |
| `--ink-soft` | `--bg-0` | 9.83 | AA, AAA |
| `--ink-soft` | `--field-cap` (subline in the falling light, worst case) | 5.7 | AA |
| `--ink-quiet` | `--bg-0` | 5.95 | AA |
| `--ink-quiet` | `--bg-2` (placeholder tag in a card) | 5.50 | AA |
| `--black` | `--paper` (Contact pill, hover) | 17.74 | AA, AAA |
| `--border-control` | `--bg-0` (pill border, non-text) | 3.83 | 3:1 non-text |
| `--labs` | `--bg-0` / `--bg-2` (dot and line art, non-text) | 4.35 / 4.02 | 3:1 non-text |
| `--studio` | `--bg-0` / `--bg-2` (non-text) | 6.91 / 6.39 | 3:1 non-text |
| `--robotics` | `--bg-0` / `--bg-2` (non-text) | 13.49 / 12.47 | 3:1 non-text |

Rules that follow from the numbers:

- **No text is ever set on an accent ground.** Near-black on Labs blue is 4.35 and fails AA for small text. The accent fill lives in the card shell, and all card text sits outside the shell on `--bg-0`.
- **No accent is used as a text color.**
- `--ink-quiet` on `--field-cap` fails, so quiet ink never sits in the falling light. The clock's "Cairo" label uses `--ink-soft` for that reason.
- No text is ever placed over the lit letters themselves.
- The field cap is enforced in the shader and the still, and verified in Phase 2 by sampling screenshots under every text box.

### How sparingly the accents appear

At rest, a visitor sees color in exactly two places:

1. A 6 px dot before each card name.
2. Three faint gels where the falling light reaches the cards, one behind each card, mixed at no more than 14% into the paper-white light.

On hover or keyboard focus of a card, that card's shell fills with its accent, and the light in the name takes up to 35% of that accent while that card's gel rises to 45%. One accent is strong at a time.

---

## 3. Layout

### Spatial thesis

A masthead. Reading order runs top to bottom and left to right like a front page: the name, its dateline, the statement, then three ways in. Everything is left-aligned to one edge. The light falls straight down, so the vertical striations are also the page's implied columns. One element breaks the order: the third card is rotated.

### Grid

- 12 columns. Content max width 1312 px (1440 minus two 64 px gutters). Above 1440 the content stays 1312 and the light keeps filling the viewport.
- Spacing scale, 4-unit base: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.
- The part above the cards is at least `100svh − peek` tall, so the cards peek by a fixed amount at the fold. `svh`, not `vh`, so mobile browser chrome never crops them.
- The cards continue below the fold. Scrolling about 230 px on desktop brings them fully into view. That short scroll is what the hero's exit motion is tied to.

| Width | Gutter | Wordmark | Headline | Cards |
| --- | --- | --- | --- | --- |
| 1440 | 64 | 1312 × 447 | 88 px, one line, subline at its right | 3 across, 421 wide, peek 184, third rotated 5° |
| 1024 | 40 | 944 × 321 | 62 px, one line, subline at its right | 3 across, 299 wide, peek 168, third rotated 5° |
| 768 | 32 | 704 × 240 | 72 px, two lines, subline below | 3 across, 224 wide, square shells, third rotated 4° |
| 390 | 20 | 350 × 119 | 44 px, two lines, subline below | Three rows, full width, no rotation |
| 360 | 16 | 328 × 112 | 40 px, two lines, subline below | Three rows, full width, no rotation |

The wordmark is as wide as the content, and the content's measure follows the name: on a short screen the name is capped at 50svh tall, and the whole column narrows with it (from 1312 px down), so the dateline, the statement and the cards always end on the name's right edge. At 1366×768 the measure is 1128 px. The headline size is `clamp(60px, 6.7cqw, 88px)` from 1024 up (6.7% of the measure, so it shrinks with the measure and stays on one line) and `clamp(40px, 11.2vw, 72px)` below.

The statement is anchored just above the cards. On tall screens (a portrait tablet, a phone) the open space this leaves between the dateline and the headline is where the falling light is seen.

### Composition by width

**1440.**

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                                                                              │
│  ▐▌▐▌   ▐▌▐▌                                                   ▐▌            │
│  ▐▌▐▌▌ ▐▐▌▐▌   ▄▄▄▄▄     ▄▄ ▄▄▄    ▄▄▄▄▄      ▄▄▄▄▐▌                         │
│  ▐▌ ▐▌▐▌ ▐▌  ▐▌    ▐▌   ▐▌▀   ▀   ▀    ▐▌   ▐▌   ▐▌    ← "Mourad", full width, │
│  ▐▌  ▐▌  ▐▌  ▐▌    ▐▌   ▐▌        ▄▀▀▀▀▐▌   ▐▌   ▐▌      letters made of      │
│  ▐▌      ▐▌   ▀▄▄▄▄▀    ▐▌        ▀▄▄▄▀▐▌    ▀▄▄▄▀▌      striated light       │
│  ║║      ║║    ║║║║      ║║         ║║║ ║║     ║║║║║   ← light falls from     │
│  Labs, Studio, Robotics, About                 ● Cairo 00:15   (Contact)     │
│  ──────────────────────────────────────────────────────────────────────────  │
│  ║║      ║║    ║║║║      ║║         ║║║ ║║     ║║║║║                         │
│  One team. Three ways to build.                  Labs, Studio, Robotics.     │
│                                                  One senior team in Cairo.   │
│  ║       ║      ║║        ║          ║   ║       ║║                          │
│  ● LABS      Enter Labs ↗   ● STUDIO   Enter Studio ↗    ● ROBOTICS   Enter… │
│ ┌──────────────────────┐   ┌──────────────────────┐   ┌─────────────────────╲│
│ │ ┌──────────────────┐ │   │ ┌──────────────────┐ │   │ ┌──────────────────┐ ╲
├─┴─┴──────────────────┴─┴───┴─┴──────────────────┴─┴────╲┴──────────────────┴─┤ ← fold
  (cards continue about 164 px below the fold)
```

**1024.** Same composition at smaller sizes.

**768.** The headline breaks into its two sentences and the subline moves under it. In each card the action sits under the arm name, because a 224 px card cannot hold both side by side with room to spare.

**Landscape phones (under 500 px tall).** The wordmark is capped at 36svh, the dateline stays on one row, and the headline goes back to one line at 32 to 44 px with the subline at its right, so the name, the statement and the three card labels are all in the first screen.

**390 and 360.** The wordmark still spans the full width, so the name is the first thing on a phone too. The dateline becomes two rows: the sentence nav, then the clock at the left with the Contact pill at the right. Headline in two lines, subline under it. The cards become three rows, each 72 px tall: a small thumbnail of the visual at the left with its "Sample" tag as a caption under the art, then the arm name with "Enter Labs ↗" under it. All three calls to action are in the first viewport and the page does not scroll. No rotation, no gels.

```
┌────────────────────────────┐
│ ▐▌▌▐▌ ▄▄  ▄▄▄  ▄▄▄  ▄▄▐▌   │
│ ▐▌▐▌▌▐▌▐▌ ▐▌  ▄▀▐▌ ▐▌ ▐▌   │
│ ▐▌  ▌ ▀▀  ▐▌  ▀▄▐▌  ▀▀▀▌   │
│ ║║ ║║ ║║  ║║   ║║║   ║║║   │
│ Labs, Studio, Robotics,    │
│ About                      │
│ ● Cairo 00:15    (Contact) │
│ ────────────────────────── │
│ One team.                  │
│ Three ways to build.       │
│                            │
│ Labs, Studio, Robotics.    │
│ One senior team in Cairo.  │
│                            │
│ ┌─────┐ ● LABS             │
│ └─────┘ Enter Labs ↗       │
│ ┌─────┐ ● STUDIO           │
│ └─────┘ Enter Studio ↗     │
│ ┌─────┐ ● ROBOTICS         │
│ └─────┘ Enter Robotics ↗   │
└────────────────────────────┘ ← fold
```

DOM order equals visual order at every width: wordmark, nav links, clock, Contact, headline, subline, cards (Labs, Studio, Robotics). The canvas and the light layers are `aria-hidden` and outside the tab order.

---

## 4. Type

Only three families load on mourad.com: Instrument Serif (400 roman and 400 italic), Geist Sans, Geist Mono. All self-hosted.

| Element | Token | Setting |
| --- | --- | --- |
| Wordmark | — | "Mourad" in Instrument Serif 400, converted to outlines and shipped as one SVG path. It does not depend on a font loading |
| Headline | `display-xl` range | Instrument Serif 400, 60 to 88 px from 1024 up and 40 to 72 px below (see section 3), line height 1.0, tracking −0.02em, `--ink`, left-aligned |
| The italic word | same | Instrument Serif 400 italic on the single word "build". The period stays roman |
| Subline | `data` | Geist Mono 400, 13 px, line height 1.6, `--ink-soft`, `text-wrap: balance`, max 30ch. Right-aligned to the edge of the measure when it sits beside the headline, left-aligned when it is stacked under it |
| Nav sentence | `body` | Geist Sans 400, 16 px, `--ink` links with `--ink-quiet` commas. Sentence case |
| Clock | `data` | Geist Mono 400, 13 px, tabular figures. "Cairo" in `--ink-soft`, time in `--ink` |
| Contact pill | — | Geist Sans 500, 14 px |
| Card name | `label` | Geist Mono 500, uppercase, 12 px, +0.08em, `--ink` |
| Card action | — | Geist Sans 500, 14 px, `--ink`, ends in ↗ |
| Subdomain (on hover) | `data` | Geist Mono 400, 13 px, `--ink` |
| Placeholder tag | `label` | Geist Mono 500, uppercase, 11 px, +0.08em, `--ink-quiet` on a `--bg-2` chip at the top-left of the panel, so it is inside the part of the card that peeks above the fold and stays legible over the visual. It reads "Sample" (the word `CLAUDE.md` uses), or "Concept" on the Robotics card |

**The wordmark's typeface.** The founder asked for "a fitting professional font". Instrument Serif is the brand's display serif, it is already the voice of every headline, and at this size its tall, slightly condensed letters give the light narrow vertical openings that agree with the striations. The choice is easy to change: the wordmark is one path in one file.

**Headline treatment.** Placeholder copy, marked in code: "One team. Three ways to *build*." It is authored as two sentence spans. From 1024 up they sit on one line. Below that each takes its own line. The break is always between the sentences. No text-splitting library is involved.

**The headline is smaller than the 128 px top of `display-xl`** because the wordmark already carries the display scale. Two serif settings at 128 px and 447 px would compete. It stays inside the token's 128 to 56 range on desktop and drops to 40 on the narrowest phones, where the token's floor of 56 would force three lines.

**Line length.** Headline: about 30 characters on one line. Subline: 30ch. There is no body paragraph in this scope.

**Fallback metrics.** Each web font declares a metric-matched fallback through `next/font`. The target is zero layout shift when fonts swap. Measured in Phase 2.

**Resolved conflict.** `00-overview.md` assigns the mono uppercase `label` token to "Nav"; the mourad.com plan says the nav is "written as a sentence". The founder confirmed the sentence in Geist Sans.

---

## 5. Hero visual

### The idea

The wall is dark. The name is cut through it. Behind the wall is a lamp. What the visitor sees is the light that gets through: inside the letters, and falling from them.

### The letters

- **Fill.** Fine vertical striations in `--paper`, each bar slightly different in brightness, slightly brighter toward the foot of each letter. The spacing is always a whole number of device pixels (a 2 px line every 4 px at 1x, a 1.5 px line every 3.5 px on dense screens), because a fractional period beats into moiré.
- **Depth.** The wall has thickness. The inner edge of each letter that faces the lamp is lit, the opposite inner edge is in shadow. The effect is two pixels wide and is what makes the letters read as openings and not as paint.
- **Material.** The plan's "frosted glass": the openings are glazed with fluted, frosted glass, which is why the light arrives as striations and why it never shows a hard hot spot.

### The falling light

- Shafts of the same striated light fall straight down from the letters. Under each letter stroke there is light; under the gaps between letters there is less. They are brightest just under the name and fade down the page.
- In the band behind any text (dateline, headline, subline) no pixel exceeds `--field-cap`.
- Where the shafts reach the cards, three soft zones carry the arm accents at up to 14%.
- 3% monochrome film grain, WebGL only.

### The pointer

The lamp behind the wall follows the pointer slightly. Letters nearer the pointer are brighter, the lit inner edges swap sides as the lamp crosses a letter, and the shafts lean a few pixels. Values are in the motion spec.

### The still (first paint)

The still is not an image. It is the same picture drawn with inline SVG and CSS, so it costs no request, is sharp at every size, and is on screen in the first frame:

- The wordmark path filled with an SVG pattern of vertical bars under a vertical brightness ramp.
- The shafts: columns of the same bars under the stems of the letters, fading down the page. Where the stems are is computed from the wordmark's outline by the generator script and shipped as a plain CSS gradient (`WORDMARK_STEMS`), so the columns sit exactly under the strokes.
- The gels: three radial gradients at the foot.
- The tint on card hover works in the still too, through CSS `:has()`, with no JavaScript.

With no JavaScript, no WebGL, reduced motion, or a touch device, the still is the finished hero. On devices with a fine pointer, WebGL draws the same picture in the same place, from the same path and the wordmark's measured position, and crossfades over the still. Phones and tablets keep the still on purpose: on a dense screen the vector name is sharper than any texture, and a 240 KB download is not worth a shimmer.

### Provisional parts

- The wordmark's typeface is provisional until the founder signs off on it. It lives in one file, `packages/ui/src/wordmark-path.ts`, generated by a script from the font file.
- The launch checklist item about a GLB monogram no longer applies. `docs/plans/` should be updated to say the logo is a wordmark. Not done here, because the plans are the founder's documents.

---

## 6. Arm cards

Each card is one link. The whole card is the target.

### Anatomy

```
● LABS                          Enter Labs ↗      ← label row, on --bg-0, outside the shell
┌───────────────────────────────────────────┐
│ ┌───────────────────────────────────────┐ │    ← shell: --bg-1, radius 20, 10 px bezel
│ │ SAMPLE                                │ │
│ │            visual panel               │ │    ← panel: --bg-2, radius 12
│ │                                       │ │
│ └───────────────────────────────────────┘ │
└───────────────────────────────────────────┘
```

- **Label row.** A 6 px accent dot, the arm name in the `label` token, and at the right the action "Enter Labs ↗". ↗ because the subdomains are separate sites (founder confirmed).
- **Shell.** Thick soft bezel, after FluxEdit's cards. This is the part that fills with the accent.
- **Accessible name.** "Enter Labs, labs.mourad.com".
- **Sizes.** Shell aspect 4:3 at 1440 and 1024, 1:1 at 768. Full card height at 1440 is about 348 px, of which 184 px peeks.
- **The rotated one.** The Robotics card rests at 5° clockwise, pivoting on its bottom-left corner, label included, so it leans away from the Studio card and never touches it.

### Content per card

Nothing real exists for any of the three (founder, 22 Nov 2026), so each visual is a placeholder drawn in code and tagged inside its panel in every environment.

| Card | The plan asks for | Placeholder in this build |
| --- | --- | --- |
| Labs | A tiny live experiment (one of the playground letters) | A letter "L" built from a field of short white strokes that lean while the card is hovered. SVG and CSS only, no script |
| Studio | The latest case-study still | An empty frame with crop marks and a stepped tone ramp, plainly a slot waiting for an image. No fake client, no fake UI |
| Robotics | A raw concrete room with a wireframe of the finished interior | A one-point-perspective room in flat concrete greys with a wireframe of walls and a ceiling grid over it. The wireframe is a neutral grey at rest and `--robotics` on hover, focus and press, so the accent rule in section 2 holds and one arm does not outweigh the other two. Tagged "Concept" |

### States

| State | What changes |
| --- | --- |
| Rest | Shell `--bg-1`, dot in accent, action reads "Enter Labs ↗" |
| Hover (fine pointer only) | Card lifts 16 px. Shell fills with the accent from the bottom up. The action text is replaced by the subdomain in mono. The arrow nudges up and right. The Robotics card straightens to 0°. The light in the name takes the accent |
| Focus-visible | The same end state as hover, applied without movement, plus the focus ring around the whole card |
| Pressed | Shell scales to 0.985. On touch, the fill appears on press |
| Leaving (after click) | See "To the arm subdomains" in the motion spec |

The inner panel never changes color, so the placeholder visual and its tag keep their contrast in every state.

---

## 7. Details

- **Skip link.** "Skip to the three arms" is the first tab stop, hidden until focused.
- **Wordmark as a link.** The wordmark is the home link, with the accessible name "Mourad, home". It is the second stop in the tab order.
- **Dateline.** One row under the wordmark, closed by one `--rule` hairline. It is the only rule on the page.
- **Cairo clock.** "● Cairo 00:15". The dot is `--ink`, 6 px, not green. The time is real, in the `Africa/Cairo` zone through `Intl.DateTimeFormat`, 24-hour, tabular figures, inside a `<time>` element. A tiny inline script writes it before first paint so there is no flash and no stale server time. Width is reserved. It is not an ARIA live region. Its accessible label is "Local time in Cairo".
- **Contact pill.** Secondary style from the CTA system: a ghost pill with a 1 px `--border-control` border, 36 px tall with a 44 px hit area, label "Contact", linking to `/contact`. On hover it fills `--paper` with `--black` text.
- **Cursor.** The system cursor. No custom cursor, no magnetic effects.
- **Focus rings.** A double ring that reads on any ground: 2 px `--black` inside, 2 px `--ink` outside, offset 2 px. Shown on `:focus-visible` only, instantly.
- **Selection.** `::selection` is `--paper` background with `--black` text.
- **Favicon.** The wordmark's "M" in `--ink` on `--bg-0`, as an SVG icon, cut from the same path.
- **Placeholder styling in development.** Anything marked as placeholder (headline, subline, card visuals) gets a dotted outline and a small "SAMPLE" tag in development builds, per rule 1 in `CLAUDE.md`.

---

## 8. Decisions

All five from revision 1 are settled: wordmark instead of a monogram (founder), masthead layout (this revision, replacing the rejected one), nav sentence in Geist Sans (confirmed), cards continue below the fold (confirmed), accents as dots and gels (confirmed), subline wording (confirmed), ↗ on card links (confirmed).

Still provisional: the wordmark's typeface, and the headline copy.

---

## 9. Review against generic defaults

Three things here match known "generated page" traits. All three are pinned by the plans, so they stay:

| Trait the skill warns about | Why it stays |
| --- | --- |
| One italic word in a serif headline | Pinned: "Instrument Serif, one italic word per headline" (`00-overview.md`) |
| Uppercase mono labels, mono for small data | Pinned: the `label` and `data` tokens (`00-overview.md`) |
| Tinted near-black ground; arrows appended to links | Pinned: neutrals `#0c0c0d` / `#121212`, and "→ for internal links, ↗ for external ones" |

What changed after review:

- **Revision 1:** a centered headline over a glass slab on one axis. **Rejected by the founder** as traditional. **Now:** the name is the hero and the page is a masthead. The object in the middle of the screen is gone.
- **Risk checked:** a masthead with a dateline can slide into the "broadsheet" look (hairlines everywhere, dense columns). This design uses one hairline, no columns and no numbered labels.
- **Removed:** a small wordmark in the nav (the masthead is the wordmark), the LABS / STUDIO / ROBOTICS lockup matrix in the nav (the three cards already say it, and it would add a second row of small caps), a "scroll" hint, numbered card labels.
- **Accents** stay as dots and gels at rest, with a fill only under the pointer.

---

## 10. As built

`DESIGN.md` at the repo root was written from the code after the build and is the record of what shipped. Where this spec and the code differ, the code and `DESIGN.md` are right. The differences found by the documenter's audit:

- **Focus ring.** A 2 px `--ink` outline at offset 4 px over a 4 px `--black` band. Cards use 10 px and 10 px, phone rows 4 px and 4 px. Nav links use a single ring at offset 0 so it never covers a neighbor.
- **Quiet ink in the light.** The nav's commas are `--ink-quiet` and do sit in the falling light. They are decorative punctuation, hidden from assistive technology.
- **Gels.** The still's gels are 10% and do not change on hover. The 14% at rest and 45% while an arm holds the light exist only in the live scene.
- **How the still is drawn.** CSS `repeating-linear-gradient` bars masked by the wordmark as an SVG data URI, not an SVG pattern.
- **Swap to WebGL.** One matched frame, not a crossfade (see the motion spec).
- **Film grain.** Amplitude 0.024, static, stronger inside the letters.
- **Grid.** There is no 12-column grid in code. The only grid is the three-column card row.
- **Development placeholder styling.** A 1 px dashed outline on the headline and subline. The card visuals carry their visible "Sample" or "Concept" tag in every environment instead.
- **Tokens.** `--scrollbar: #3a3a40` exists in code and is not in the table in section 2.
