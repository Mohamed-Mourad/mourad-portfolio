# 19 · Start a project: the button that becomes the brief form

Status: specced 5 Dec 2026, from the founder's idea 2 in spec 18. Direction pinned; `seed: none (pinned)`.

**Job:** let a visitor who has just read how a Studio commission works start one there, without leaving the page. The button doesn't open the form: it grows into it.

**Founder's decisions (5 Dec 2026):**
- The form takes the steps' place. While it is open the steps are hidden, and they come back when it closes.
- Its border is the hero card's contribution grid.
- A focused field looks like the highlighted part of the commission rail.
- The pill itself grows into the form.
- The border ripples only while the pill grows. After that it is faint and still.
- **Revised the same day: the button is square, after a "pixel dissolve" reference.**
  - Hovering it reveals its squares.
  - Clicking expands it: the two-square border stays, and the inside empties.
  - Then the form's details appear, as before.
- The typewriter drawing comes last, under the Message field, as the sheet it types on. It is kept only if it doesn't make the form too much once seen in place.

## 1. Where it sits

```
How a Studio commission works                         [ START A PROJECT ┆ + ]

01 Brief            02 Proposal          03 Build             04 Launch
────────────────────────────────────────────────────────────────────────────────
```

The button returns to the right of the commission header, where it was before 5 Dec 2026.

- **Square.** It was first an exception to the CTA system's pills. The same day the founder made every button square after it (`@mourad/ui/Button`, plan 00's CTA system). This one draws its own squares, because they grow into the panel's border.
- **Shape:** 48 px tall, with a 1 px `--border-control` border.
- **Label:** "Start a project" (Studio's global CTA) in Geist Mono capitals, 0.8125rem, tracked 0.06em.
- **Then** a dashed 1 px rule, and "+", since it opens in place. Before hydration and without JavaScript it is a link to /contact, so its sign is "→".
- **Hover (mouse) or keyboard focus:** its squares dissolve in over 240 ms, each cell appearing whole at its own moment.
  - The squares are the hero grid's cells in Studio's color: a ring two cells deep round the button, up to level 3, and the cells inside it, up to level 2 so the label stays clear.
  - On leaving they dissolve out over 200 ms.
  - Touch has no hover: a tap goes straight to the open.

Open (≥ 1024 px):

```
How a Studio commission works
┌───────────────────────────────────────────────────────────────────────────┐
│ 01                                                                    ✕  │
│ │                          Name                    Email                  │
│ Brief                      ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁   ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁  │
│ Tell us the problem, who   Project                                        │
│ it is for and when it      ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁  │
│ matters.                   Timeline                Budget range           │
│                            ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁   ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁  │
│                            Message                                        │
│                            ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁  │
│                            (the typewriter, section 7)                    │
│ Or write to                ( Send brief )                                 │
│ hello@mourad.com                                                          │
└───────────────────────────────────────────────────────────────────────────┘
   (the contribution grid, two rows of 5 px cells, around the panel)
```

- **The panel** fills the steps' area at full width, at the hero card's ground (`--bg-1`), square, with the card's 1 px top highlight. The padding is 48 px, or 24 px below 700 px.
- **Two columns, as on /contact** (13-contact.md):
  - **Left (4 of 12):**
    - The step's number `01` in mono, with its guide line in Studio's color.
    - "Brief" in Instrument Serif 2rem.
    - Step 01's own line.
    - At the bottom, "Or write to hello@mourad.com".
  - **Right (7 of 12, one column gap):** the fields.
- **Below 1024 px:** one column, the step block over the fields. Below 700 px, the paired fields stack.
- **Close (✕):** an icon-only button at the panel's top-right corner. It is 44 × 44 px, with `aria-label="Close the brief form"`.

## 2. The fields

These are /contact's Studio route, with the same schema, server action, spam checks and Resend email. The route is fixed to `studio` by a hidden field.

| Field | Control | Notes |
| --- | --- | --- |
| Name (required) | text | `autocomplete="name"` |
| Email (required) | email | `autocomplete="email"` |
| Project (required) | text | One line: what it is |
| Timeline | select | /contact's four options, default "Not sure yet" |
| Budget range | select | /contact's brackets, **placeholder** until the founder confirms them |
| Message (required) | textarea, 6 rows | The typewriter will sit under it (section 7) |

- **Primary:** "Send brief", the site's square button with Studio's squares. It reads "Sending…" and is `aria-disabled` while sending.
- **Secondary:** "Book a call ↗", only when `NEXT_PUBLIC_CALCOM_STUDIO` is set (hidden today).
- **States:** the same as 13-contact.md: inline errors, focus on the first invalid field, and the assertive error line.
- **Success:** the right column is replaced by a polite status: "Thanks, {name}. Your brief is with Studio. We'll reply by email." It takes focus.
- **A closed form keeps what was typed.** Reopening it shows the draft.

## 3. A field's states: the rail's highlight

The commission rail is a 12 px band. A step's segment is lit by:
- a 1 px Studio-colored line above and below it,
- a 12% Studio fill,
- its number turning ink, with the 1 px guide from the number down to the rail turning Studio.

A field follows the same structure: **label → guide → field**.

| State | Label | Guide (1 px × 8 px, under the label's first letter) | Field |
| --- | --- | --- | --- |
| Rest | `--ink-soft` | `--border-control` | 5% ink fill. The bottom line is 1 px `--border-control` (3.8:1, the non-text minimum), and the top line is transparent |
| Focus (`:focus`, mouse or keyboard) | `--ink` | `--studio` | The top and bottom lines are 1 px `--studio`, with a 12% Studio fill: the rail's lit segment |
| Invalid | `--ink` | `--ink` | Both lines are 1 px `--ink`, with the error under the field |

- No side borders, like the rail's segments. The fields keep radius 0.
- On these fields, the focus ring is the highlight: Studio on near-black is 6.9:1. The double ring stays on every other control: the button, ✕, Send, and the links.
- **Transitions are the rail's own:** `--dur-fast` on `--ease-out` for color, border and background.

## 4. The morph

One progress value, `v` from 0 to 1, drives everything that has to stay in step. At 0 the panel is the button; at 1 it is the panel. One rAF loop runs only while `v` is changing.

**Open: 600 ms on `--ease-in-out`** (a morph on screen: it starts and lands softly).

| Part | What happens |
| --- | --- |
| The shell | The panel's ground is a clipped layer over the commission block: `clip-path: xywh(x y w h)`. It goes from the button's box to the panel's box, square throughout |
| The button | Its label, rule and border fade out over the first 6% of the growth |
| The squares | The cells inside the button dissolve away over the first 30%, leaving the inside empty. The ring keeps its hover levels and grows with the box (section 5) |
| The steps | Fade out in 200 ms, then become `inert` and hidden |
| The stage's height | Goes from the steps' height to the panel's height on the same curve, so the page below moves with the panel instead of jumping |
| The grid border | Ripples during the growth (section 5) |
| The panel's content | Fades in from 8 px below, in 240 ms on `--ease-out`. It starts once the shell is 90% grown, row by row 30 ms apart: the step block and ✕ first, then each row of fields |
| Focus | Moves to Name as the growth ends, with `preventScroll` |

**Close: 400 ms on `--ease-out`.** Triggered by ✕, or Escape inside the panel.
- The content fades out in 120 ms, with no stagger.
- The shell shrinks back to the button, and the stage's height returns.
- The grid fades out in 200 ms, with no ripple.
- The steps fade back in over the last 200 ms.
- The button's label fades in over the last 160 ms.
- Focus returns to the button.

**Interrupting.** A close during the open, or an open during the close, starts from where the shell is now. Each direction runs from the current `v` to its end, on its own curve, for a time in proportion to the distance left. Nothing jumps, and nothing restarts.

**Why not a height transition or a View Transition.**
- The button and the panel live in different rows, so the shell has to travel between them. One clipped layer does that with no snapshot, stretching or crossfaded text.
- The only layout animated is the stage's height. That is one element for 560 ms, and the price of not making the page below jump by about 450 px.

## 5. The border: the hero card's grid, rippling only while it grows

The ring that grows is the one the button lit on hover. With no hover first (touch, or Enter without focus-visible), the crest lights it from dark.

- **The same grid as the hero card:**
  - two rows of 5 px cells with 2 px gaps, 2 px outside the panel's edge;
  - Studio's opacities, with five levels from a value-noise field and level 4 rare.
- **The lattice is centered on the box, as on a hero card:** exactly two cells outside every side, the same distance from opposite edges. Inside the button, only cells wholly within it show, none straddling its border (founder, 5 Dec 2026: three cells on two sides and two on the others looked unpolished).
- **The lattice keeps its indices through the morph.** As the shell grows, cells join the ring at its edges instead of sliding with it. Its origin slides by less than half a cell, from centering the button to centering the panel.
- **The ripple starts at the button.** It begins at the point of the shell's edge nearest the button's center and travels both ways round the ring. Every cell has been reached by about 80% of the growth.
- **A reached cell** rises to one level above its own in 140 ms, then settles to its resting level.
- **At rest it is faint and still.** Only levels 0 and 1 show, as on a touch card's resting grid. Nothing animates while the form is open.
- **Reduced motion:** the resting grid is painted once, with no ripple.

## 6. Motion off and fallbacks

- **Reduced motion, or the page's Stop motion control** (`data-page-motion` not "playing"):
  - no morph and no ripple;
  - the steps and the panel cross-fade in 160 ms, and the height changes at once;
  - focus moves the same way.
- **Without JavaScript:** the button is a link to /contact ("Start a project →"), where the Studio route has the same fields. After hydration it becomes the button.
- **The button:** `aria-expanded` and `aria-controls` point to the panel. The panel is a `region` labelled by its "Brief" heading. While the panel is open, the button is hidden but keeps its place in the header, and ✕ is the way back.

## 7. The typewriter (last, and kept only if it holds up)

- **The drawing:** a typewriter seen from the front and a little above, drawn in the same monoline as the four commission drawings.
- **Placement:** under the Message field, so the field reads as the sheet rolled into it. Its paper slot is scaled to the field's width.
- **Drawing it:** it traces in once, after the panel's content has appeared, with the commission engine's draw-from-outside. It is drawn in `--ink-soft`, a little quieter than the step drawings. It never moves again while the form is open.
- **Process:** generated in AI Studio from a prompt in this spec's style, then traced with `scripts/commission-art/`.
- **Gate:** the founder sees the form in place first. If the drawing makes it too much, it goes, and the form loses nothing.

## 8. Checks

- [ ] The button opens and closes by mouse, by keyboard (Enter, Space, Escape) and by touch, and focus lands where section 6 says.
- [ ] Interrupting at 25%, 50% and 75% in both directions doesn't jump.
- [ ] A frame recording at 60 fps shows the shell, the height and the ripple in step.
- [ ] Reduced motion and Stop motion: a cross-fade only, and the grid painted still.
- [ ] Without JavaScript, the button links to /contact.
- [ ] Sending, invalid, error, rate-limited and success states all work, and the draft survives a close.
- [ ] 390, 768, 1024 and 1440 px.
- [ ] Review gates: review-animations, web-design-guidelines, and Impeccable critique, audit and polish.

## 9. As built (5 Dec 2026)

**Files.**
- `app/_how/proposal/Proposal.tsx`: the button, the stage, the shell and the controller.
- `BriefForm.tsx`: the form.
- `grid-ring.ts`: the border.
- `proposal.module.css`.

**Shared code.**
- The form's behavior moved into `app/_contact/useContactForm.ts`, shared with /contact.
- The contribution grid's lattice, opacities and noise moved into `app/_site/grid-cells.ts`, shared with the hero's `GridBorders.tsx`. The hero's behavior is unchanged.

**What changed from the plan, and why.**
- **The open runs 600 ms on `--ease-in-out`, not `--ease-soft`.** `--ease-soft` put most of the growth in the first two frames, so it read as a pop, not a morph.
- **The shell started in the pill's own fill** (paper-white under hover) and darkened. This was dropped with the square button, whose hover is its squares, not a fill.
- **The ripple's crest shows each cell's full level, one brighter,** as on a hero card that is awake. At levels 0 to 2 it was too faint to read. Every cell settles to the faint, still rest by 95% of the open.
- **The panel's top highlight shows only once it has grown.** Inside the growing shell it read as a stray line.
- **Opened low on the screen,** the panel can grow past the fold. Focus then brings the header up to 96 px from the top, so the first field is in view.
- **The controller reads the page clock (`performance.now()`) in its loop.** This keeps the shell in step with the CSS fades of the content, which run on that clock.

**Fixed on the way (also on /contact).**
- An empty required field showed zod's own "Invalid input: expected string, received undefined". It now says "Enter your name." and so on.
- The Project check now runs with the other fields (`when`), so every missing field shows at once, not Project last.

**Checked.**
- Open and close by mouse, keyboard (Tab, Escape) and touch, with focus on Name on open and on the button on close.
- Reduced motion: a cross-fade, and the grid painted still.
- No JavaScript: the button links to /contact, and the panel isn't shown.
- Errors, the send failure (no Resend key locally), and the draft kept across a close.
- 390 and 1440 px.
- Frame-by-frame recording under virtual time.

**The square button (5 Dec 2026, same day).**
- It replaced the pill, after the founder's "pixel dissolve" reference.
- `grid-ring.ts` gained `drawButton` (the hover's dissolve) and the inside's dissolve in `drawGrow`.
- The controller's loop also runs the hover, and only while it changes.

**Not yet run:** the review gates (review-animations, web-design-guidelines, Impeccable critique, audit and polish), and the typewriter (section 7).

**In the section header (founder, 5 Dec 2026).**
- The subheading "How a Studio commission works" is gone: the section is the commission alone. Its title stays "How we *work*", with the line "A Studio commission, from your first message to launch." (placeholder).
- The button moved into the section header's right-hand slot (`Section`'s `aside`), where sections keep their controls. On phones it sits under the line.
- `ProposalRoot` (a context) links `ProposalButton` in the header to `Proposal`, the stage below.
- The shell reaches up out of the stage to the button (its `top` set to the button's offset as the open begins), and the button sits over the shell and the squares (`z-index: 2`), so its label still fades on top of the growing ground.

