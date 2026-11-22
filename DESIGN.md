---
name: Morad
description: The name "Morad" cut through a near-black wall as striated light, with three arm cards standing in the light that falls from it.
colors:
  bg-0: "#0c0c0d"
  bg-1: "#121212"
  bg-2: "#161618"
  rule: "#26262a"
  border-control: "#6f6e69"
  scrollbar: "#3a3a40"
  ink: "#ecebe6"
  ink-soft: "#b9b8b2"
  ink-quiet: "#8f8e88"
  paper: "#f4f4f1"
  black: "#0c0c0d"
  labs: "#2f6bff"
  studio: "#ff6a4d"
  robotics: "#ffd21f"
typography:
  headline:
    fontFamily: "Instrument Serif, Georgia, 'Times New Roman', serif"
    fontSize: "clamp(3.75rem, 6.7cqw, 5.5rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.02em"
  nav:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  action:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: "1.25rem"
  label:
    fontFamily: "Geist Mono, ui-monospace, 'SF Mono', Menlo, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.08em"
  data:
    fontFamily: "Geist Mono, ui-monospace, 'SF Mono', Menlo, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
  tag:
    fontFamily: "Geist Mono, ui-monospace, 'SF Mono', Menlo, monospace"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.08em"
rounded:
  tag: "4px"
  link: "6px"
  panel-compact: "8px"
  panel: "12px"
  shell: "20px"
  pill: "999px"
spacing:
  space-4: "0.25rem"
  space-8: "0.5rem"
  space-12: "0.75rem"
  space-16: "1rem"
  space-24: "1.5rem"
  space-32: "2rem"
  space-48: "3rem"
  space-64: "4rem"
  space-96: "6rem"
  space-128: "8rem"
components:
  pill:
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "36px"
  pill-hover:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.black}"
  nav-link:
    textColor: "{colors.ink}"
    typography: "{typography.nav}"
    rounded: "{rounded.link}"
    padding: "0 1px 0 6px"
    height: "44px"
  clock:
    textColor: "{colors.ink-soft}"
    typography: "{typography.data}"
  card-label:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
  card-action:
    textColor: "{colors.ink}"
    typography: "{typography.action}"
  card-shell:
    backgroundColor: "{colors.bg-1}"
    rounded: "{rounded.shell}"
    padding: "10px"
  card-shell-active-labs:
    backgroundColor: "{colors.labs}"
  card-shell-active-studio:
    backgroundColor: "{colors.studio}"
  card-shell-active-robotics:
    backgroundColor: "{colors.robotics}"
  card-panel:
    backgroundColor: "{colors.bg-2}"
    rounded: "{rounded.panel}"
  placeholder-tag:
    backgroundColor: "{colors.bg-2}"
    textColor: "{colors.ink-quiet}"
    typography: "{typography.tag}"
    rounded: "{rounded.tag}"
    padding: "1px 6px"
  skip-link:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.black}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
---

# Design System: Morad

Recorded from the built morad.com hero (`apps/morad/app/_hero/`, `packages/ui/src/`, `packages/three/src/`). Scope: the masthead, the statement and the three arm cards. Nothing below the cards exists yet. Where this file and the code disagree, the code is right and this file is stale.

## Overview

**Creative North Star: "The Name Is the Window"**

The page is a near-black wall. The name "Morad" is cut through it at the scale of a newspaper masthead, as wide as the content column, and the only light on the page is what comes through its five letters: fine vertical bars of paper-white light inside the letters, and columns of the same light falling straight down from their stems onto everything below. Under the name sits one dateline row (a sentence of links, the live time in Cairo, a Contact pill) closed by a single hairline, then one statement, then three cards standing in the falling light, one per arm.

The system is dark only (`color-scheme: dark`, no theme toggle) and deliberately sparse: one material, one hairline, one tilted card, three families of type. Color is almost absent at rest. Each arm's accent appears as a 6 px dot and as a faint gel where the light reaches its card, and becomes strong only for the one card being pointed at, focused or pressed, at which moment the light in the name takes that arm's color too.

The page is finished at first paint. The server-rendered HTML and CSS draw the complete lit hero, a still made of gradients and a mask, with no image request and no script. On desktop pointers a WebGL layer later draws the same picture in the same place and adds a slow shimmer and a lamp that follows the pointer. Everything else keeps the still.

**Key Characteristics:**
- One light source, one material: vertical bars of light, in the letters and falling from them.
- A masthead, not a centered hero: name, dateline, statement, three ways in, all on one left edge.
- Accents are rationed: dots and gels at rest, one arm strong at a time.
- Serif for the name and the statement, mono for facts and labels, sans for the sentence nav and actions.
- Light changes; objects barely move.
- Complete without JavaScript, without WebGL, and with reduced motion.

### Motion grammar

Motion is brightness and color first, movement second.

- **Curves.** Exactly three, defined in `packages/ui/src/tokens.css`, and no others may be added: `--ease-out` `cubic-bezier(0.23, 1, 0.32, 1)` for anything entering, lifting or answering the visitor; `--ease-in-out` `cubic-bezier(0.77, 0, 0.175, 1)` for something on screen that changes size (the handoff curtain); `--ease-soft` `cubic-bezier(0.32, 0.72, 0, 1)` for the light coming up on load. The CSS keyword `ease` is used for small color and opacity changes. Scroll-linked values are linear.
- **Durations.** `--dur-press` 120 ms, `--dur-fast` 160 ms, `--dur-exit` 200 ms, `--dur-base` 240 ms, `--dur-slow` 400 ms, `--dur-entrance` 700 ms, `--dur-ignite` 1100 ms. Entering a hover state uses 240 ms (160 ms for small color changes and the arrow); leaving uses 200 ms. Exits are faster than entrances.
- **Entrance from a visible state.** On load the light in the letters comes up from 0.22 of its resting opacity over 1100 ms on `--ease-soft` (the shafts from 0.03 to their resting 0.13). The two headline lines start at 0.45 opacity and rise 12 px and 10 px over 700 ms, delayed 80 ms and 160 ms. The cards start at 0.4 opacity and rise 28 px over 700 ms, delayed 380, 440 and 480 ms. Only the subline starts from 0 (600 ms, delayed 300 ms, 6 px). The nav, clock and pill do not animate. All of it is CSS keyframes with `animation-fill-mode: backwards`, so it runs from the first frame without script.
- **Hover is read from the thing that does not move.** Card hover is matched on the list item, not the card, and the lifted card keeps an invisible hit area in its resting pose, so a card that lifts 16 px and straightens never slides out from under the pointer. Hover styles exist only inside `@media (hover: hover) and (pointer: fine)`.
- **Keyboard focus is never animated.** `:focus-visible` shows the hover end state with `transition: none`, the ring appears at once, the light takes the arm's color at once, and activating a card from the keyboard navigates with no curtain.
- **The light settles.** In the live scene, after 5 s with no pointer, hover, press or scroll activity the shimmer eases to rest over 1.2 s and drawing stops entirely; any activity brings it back over 0.8 s. The scene also stops while the hero is off screen or the tab is hidden.
- **Scroll.** Where the page can scroll, the statement rises 28 px and the light's strength falls from 1 to 0.55, scrubbed linearly to the scroll. The statement never fades. Nothing is pinned.
- **Handoff.** A mouse click on a card never delays the link. A layer in the arm's accent opens from the card shell's rounded rectangle to the full viewport (480 ms, `--ease-in-out`) while the masthead, statement and cards fade out in 200 ms. If the navigation has not committed after 4 s, the page is given back.
- **Reduced motion is a designed still.** With `prefers-reduced-motion: reduce` the hero is fully lit from the first frame, the headline, subline and cards fade together from 0.6 over 300 ms with no movement, nothing lifts, slides or scales, the accent fill and the action text crossfade in 160 ms, the tilted card keeps its tilt in every state, the clock dot does not pulse, and neither the WebGL scene nor the motion script is loaded.

### What is provisional

- **The wordmark typeface.** The name is set in Instrument Serif 400 and shipped as outlines generated by `packages/ui/scripts/make-wordmark.mjs` into `packages/ui/src/wordmark-path.ts`. It is provisional until the founder signs off. Changing it means changing one font path and rerunning the script; the measure constant below changes with it.
- **The headline and the subline.** "One team. Three ways to *build*." and "Labs, Studio, Robotics. One senior team in Cairo." are placeholder copy, marked `data-placeholder` in code and outlined with a 1 px dashed line in development builds.
- **The three card visuals.** No real Labs experiment, Studio case study or Robotics image exists. Each panel holds a drawing made in code and carries a visible tag in every environment: "Sample" on Labs and Studio, "Concept" on Robotics. Their one-off greys are not system colors.
- **The accent values.** The three arm accents are starting values, not yet confirmed.

## Colors

A near-black ground, warm paper-white ink and light, and three arm accents held almost entirely in reserve.

### Primary
- **Lamp Paper** (`paper`, #f4f4f1): the color of the light. It fills the bars in the letters and the shafts, and is the resting value of `--lamp`, a registered color property that is mixed toward an arm accent while that arm holds the light. Also the fill of the Contact pill on hover and press, the skip link, the text selection and the caret.

### Secondary
The three arms are equals; none is "the" brand color.
- **Labs Blue** (`labs`, #2f6bff), **Studio Coral** (`studio`, #ff6a4d), **Robotics Yellow** (`robotics`, #ffd21f): each appears as the 6 px dot before its arm's name, as its gel, as the fill of its card shell while active, as the tint of the light (35% accent into Lamp Paper), and as the handoff curtain. Robotics Yellow is also the stroke of the Robotics wireframe while that card is active.

### Neutral
- **Wall Black** (`bg-0`, #0c0c0d): the page ground and the browser theme color. `black` is the same value under the name used for text on Lamp Paper and for the dark band of the focus ring.
- **Shell Black** (`bg-1`, #121212): the card shell at rest.
- **Panel Black** (`bg-2`, #161618): the card's inner panel and the chip behind a placeholder tag. It never changes with state.
- **Hairline** (`rule`, #26262a): the one decorative rule under the dateline. Not a control boundary.
- **Control Border Grey** (`border-control`, #6f6e69): the 1 px border of the Contact pill at rest.
- **Scrollbar Grey** (`scrollbar`, #3a3a40): the scrollbar thumb, on a Wall Black track.
- **Warm Paper Ink** (`ink`, #ecebe6): the headline, nav links, card names, card actions, the clock's time and dot, and the outer band of the focus ring.
- **Soft Ink** (`ink-soft`, #b9b8b2): the mono subline and the clock's "Cairo" label, both of which sit where light falls.
- **Quiet Ink** (`ink-quiet`, #8f8e88): placeholder tags, the commas between nav links, and the development-only placeholder outline.

### Named Rules
**The Dots and Gels Rule.** At rest an accent is only a 6 px dot before an arm's name and a faint gel where the falling light reaches that arm's card (10% accent in the still, behind the bar mask). Nothing else on the resting page is colored, including the Robotics wireframe, which is neutral grey until its card is active.

**The One Arm at a Time Rule.** An accent becomes strong only for the card under the pointer, under keyboard focus, or being pressed: that card's shell fills with its accent and the light in the name is mixed 35% toward it. The other two arms stay at rest and are never dimmed.

**The No Text on Accent Rule.** No text is set on an accent ground, and no accent is used as a text color. The accent fill lives in the shell's bezel, under a Panel Black panel that never changes; the card's name and action sit outside the shell on Wall Black.

**The Field Cap Rule.** Light that falls behind text is limited so the text stays readable. In the shader the falling light is clamped to 0.17 of Lamp Paper over Wall Black; in the still the shafts are a layer at 0.13 opacity (0.2 below 1024 px). No text is ever placed over the lit letters themselves.

## Typography

**Display Font:** Instrument Serif 400, roman and italic (with Georgia, Times New Roman, serif)
**Body Font:** Geist Sans (with system-ui, sans-serif)
**Label/Mono Font:** Geist Mono (with ui-monospace, SF Mono, Menlo, monospace)

**Character:** An editorial serif speaks twice, once as the name and once as the statement; a grotesk carries the things a visitor clicks; a mono carries facts. All three are self-hosted: Geist from the `geist` package, Instrument Serif through `next/font/local` with `display: swap` and a metric-adjusted Times New Roman fallback. No other family or weight is loaded.

### Hierarchy
- **Wordmark** (Instrument Serif 400 roman, outlines): not live text. One path, aspect 2.9372 to 1, as wide as the measure and capped at 50svh tall (about 1312 by 447 px in a 1440 by 900 px window). It is used as a mask over the bars of light, so it renders before any font loads.
- **Headline** (Instrument Serif 400, `clamp(3.75rem, 6.7cqw, 5.5rem)`, sized from the measure so it stays on one line when the measure narrows, line-height 1, tracking -0.02em, `text-wrap: balance`): the statement. Below 1024 px it is `clamp(2.5rem, 11.2vw, 4.5rem)` and each sentence takes its own line; on short landscape screens it is `clamp(2rem, 5vw, 2.75rem)` on one line.
- **Nav** (Geist Sans 400, 1rem, line-height 1.5): the sentence nav, in sentence case.
- **Action** (Geist Sans 500, 0.875rem): the Contact pill (line-height 1), each card's "Enter Labs" action (line-height 1.25rem) and the skip link (line-height 1.5).
- **Label** (Geist Mono 500, 0.75rem, line-height 1.4, tracking 0.08em, uppercase): an arm's name on its card.
- **Data** (Geist Mono 400, 0.8125rem): the clock (line-height 1.5, tabular figures), the subline (line-height 1.6, at most 30ch, balanced) and the subdomain that replaces a card's action (line-height 1.25rem).
- **Tag** (Geist Mono 500, 0.6875rem, line-height 1.4, tracking 0.08em, uppercase): the "Sample" and "Concept" tags.

### Named Rules
**The One Italic Rule.** Italic is used on exactly one word of the headline ("build"). The period after it stays roman. The italic is the emphasis, so the word gets no other treatment.

**The Shared Baseline Rule.** When the subline sits beside the headline, its last line shares the headline's baseline. The lift is computed from the two fonts' metrics (`max(0px, headline size * 0.168 - 0.523em)`), not nudged by eye, so it holds at every headline size.

**The Mono Is for Facts Rule.** Uppercase tracked mono appears only as a card's arm name and as a placeholder tag. Sentence-case mono carries the clock, the subline and the subdomains. Mono is never used for the nav or for a call to action.

## Layout

**The Measure Follows the Name Rule.** The content column is `min(1312px, 50svh * 2.9372)` wide plus two gutters, where 2.9372 is the wordmark's aspect ratio. On a short screen the name is capped at half the viewport height, and the whole column narrows with it, so the dateline, the statement and the cards always end on the name's right edge. The column is never wider than 1312 px and is centered.

Spacing uses a 4-unit scale: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 px (`--space-4` to `--space-128`).

Vertical structure, top to bottom:

- The top block (name, dateline, statement) is at least `100svh - peek` tall, so the cards show a fixed amount above the fold. `svh` is used so mobile browser chrome never crops them.
- The wordmark starts 24 px from the top. The dateline sits 8 px under it with 8 px beneath, then the hairline.
- The statement is pushed to the bottom of the top block (`margin-top: auto`, at least 48 px above it), so on tall screens the open space between the dateline and the headline is where the falling light is seen. 32 px separates it from the cards.
- The cards are three equal columns with a 24 px gap. The hero ends 64 px below them.

Everything is left-aligned to one edge except the right-hand group of the dateline and the subline, which are set against the right edge of the measure in line with each other. The third card is the one element that breaks the grid.

### Responsive behavior

| Condition | What changes |
| --- | --- |
| 1280 px and up | Gutter 64 px. Peek 184 px. Cards three across, 24 px gap, shells 4:3, third card tilted 5 degrees. Headline on one line with the subline at its right. |
| Below 1280 px | Gutter 40 px. Peek 168 px. |
| Below 1024 px | Gutter 32 px. Headline switches to its smaller clamp and breaks into its two sentences; the subline moves under it, left-aligned, 16 px below; statement padding 32 px. Card gap 16 px, shells square, tilt 4 degrees. The shafts are brighter (0.2) because the gap under the name is taller. |
| Below 700 px | Gutter 20 px. Peek 268 px. Top padding 16 px. The dateline becomes two rows: the sentence nav, then the clock at the left and the Contact pill at the right in a 44 px row. The cards become three rows 8 px apart, each at least 72 px tall: a 96 px thumbnail at the left, the arm name with its action under it at the right. No tilt, no lift, no gels, no subdomain swap. The hero ends 32 px below the cards. |
| Below 375 px | Gutter 16 px. |
| Landscape and under 500 px tall | The name is capped at 36svh. The dateline and the statement keep their one-row desktop form, and the headline uses its smallest clamp with the two baselines aligned by the browser (`align-items: last baseline`). |
| Card narrower than 290 px (container query) | The subdomain is not shown; the action text stays. |
| Card narrower than 248 px (container query) | The action stacks under the arm name. |
| 2 device pixels per CSS pixel and up | The bars change from a 2 px line every 4 px to a 1.5 px line every 3.5 px. |

DOM order equals visual order at every width: skip link, wordmark, nav links, clock, Contact, headline, subline, cards (Labs, Studio, Robotics).

## Elevation & Depth

There are no drop shadows. Depth comes from light: the wall is dark, the letters are openings in it, and things below are lit from above.

### The bars of light

One material, used for the letters, the shafts and the mask over the gels.

- **Geometry.** Vertical bars. One bright line per period: a 2 px line every 4 px at 1x, a 1.5 px line every 3.5 px on dense screens. In the shader the period (3.5 CSS px) is snapped to a whole number of device pixels, never fewer than 2, because a fractional period beats into moiré.
- **Level between bars.** Half the brightness of the line (50% of the lamp color), never black. Over the gels the mask is 100% on the line and 60% between.
- **In the letters.** The bars are masked by the wordmark outline, with a slight darkening at the top of the letters (18% Wall Black fading out by 88% of the height) so the name is brightest toward its foot.
- **Falling from the letters.** The shafts are the same bars, masked to columns that sit exactly under the letters' stems (a gradient generated from the outline, each column feathered by 0.55% of the wordmark's width) and fading down the page over 62svh. Resting opacity 0.13, or 0.2 below 1024 px.
- **Gels.** Three soft ellipses behind the top of the card row, one per arm, carrying 10% of that arm's accent. Not drawn on phones.
- **Live only.** The WebGL scene adds what a still cannot: each bar has its own fixed brightness (85 to 100%), a slow noise drifts up through the bars (plus or minus 10%), the lamp sits behind the middle of the name and follows the pointer by 35% of the distance, letters near it brighten by up to 30% and bars within about 180 px of the pointer's column by up to 12%, the inner edge of each letter facing the lamp is lit and the opposite edge shaded (a 2 px effect), the shafts lean by up to 6 px, a held arm's gel rises from 0.14 to 0.45, and a static film grain is added. The falling light is clamped (see the Field Cap Rule).

### Still and live

- **The still** is the server-rendered hero: CSS gradients and one inline SVG mask, no image file. It is the first paint and it is complete.
- **Touch devices get the still and no WebGL, by design.** The live scene is requested only when the device has a hovering fine pointer, has not asked to save data, reports more than 2 GB of memory where it reports any, and can create a WebGL context. On a dense phone screen the vector name is sharper than a texture. Touch devices still load the motion layer (press tint, scroll exit, handoff).
- **The swap is one frame, not a crossfade.** The live scene is never requested before 1200 ms, after the scripted entrance has ended, and then waits for idle. When its first frames are drawn the still's letters are hidden in the same frame; two half-faded layers of light are visibly darker or brighter than one. The shafts and gels of the still fade out over 400 ms. The canvas fades only on the way out.
- **Failing safe.** If the WebGL context is lost, or the median frame over the first two seconds is slower than 40 ms even after dropping to a device pixel ratio of 1, the canvas fades out and the still remains.

### Shadow Vocabulary
- **Caught edge** (`box-shadow: inset 0 1px 0 color-mix(in srgb, var(--paper) 10%, transparent)`): the top edge of each card shell catches the falling light. The only decorative shadow in the system.
- **Focus band** (`box-shadow: 0 0 0 4px var(--black)`): the dark inner band of the focus ring. See Components.

### Named Rules
**The Light Is the Depth Rule.** Surfaces are flat. Nothing floats on a drop shadow or a blur. A surface is separated from the wall by a step of tone (Wall, Shell, Panel) and by the light that reaches it.

**The Striations Never Smooth Rule.** Light is always drawn as bars. There is no smooth glow, mesh gradient or soft bloom anywhere in the system; even the gels are seen through the bar mask.

## Shapes

- **Nested rounded rectangles.** A card shell has a 20 px radius and a 10 px bezel; the panel inside has a 12 px radius. On phones the row is 12 px, the bezel 5 px and the panel 8 px.
- **Pills** (999 px) for the two controls that are not cards: Contact and the skip link.
- **Small radii** for things that only need a soft focus shape: 6 px on nav links, 4 px on the placeholder tag and on the wordmark link.
- **Circles** only as 6 px dots: one before each arm name in its accent, one before the clock in Warm Paper Ink.
- **One hairline** (1 px, Hairline) closes the dateline. There are no other rules, dividers or card borders.
- **One tilt.** The third card rests rotated 5 degrees clockwise (4 below 1024 px, 0 on phones) about its bottom-left corner, label included, so it leans away from its neighbor. It is the single asymmetric move on the page.
- **Arrows are typed characters.** A card's action ends in ↗ because the arm sites are separate origins.

## Components

### Wordmark link
The name is the home link (accessible name "Morad, home") and the second tab stop. It is a block exactly the size of the outline, filled with the bars of light. It has no hover state. In Windows high contrast mode the masked fill is replaced by solid `CanvasText` so the name does not vanish.

### Dateline
One row directly under the name: the sentence nav at the left; the clock and the Contact pill at the right, 24 px apart; one hairline beneath.

### Sentence nav
- **Style:** "Labs, Studio, Robotics, About" set as a sentence in Nav type. The commas are Quiet Ink and hidden from assistive technology.
- **Hit area:** each link is 44 px tall.
- **Hover and press:** a 1 px underline, 0.32em below the baseline, fades in over 160 ms and out over 200 ms.
- **Focus:** a single 2 px Warm Paper Ink ring that hugs the link (offset 0, 6 px radius, no dark band), so it never covers the neighboring link.

### Cairo clock
A 6 px Warm Paper Ink dot, "Cairo" in Soft Ink, and the time in Warm Paper Ink, in Data type with tabular figures and a reserved width of 5ch. The time is the real local time in the `Africa/Cairo` zone, 24-hour, in a `<time>` element, written by an inline script before first paint and updated on the minute. The dot dips to 0.35 opacity once over 600 ms when the minute changes, never on the first reading. Without JavaScript the time is hidden and the place remains. The label reads "Local time in Cairo" to assistive technology.

### Contact pill
- **Shape:** a ghost pill 36 px tall with 16 px side padding and a 1 px Control Border Grey border; an invisible extension gives it a 44 px tall hit area.
- **Hover and press:** fills Lamp Paper with Wall Black text and a matching border, 160 ms in and 200 ms out. On press it scales to 0.97 over 120 ms (no scale with reduced motion).
- **Focus:** the default double ring.

### Statement
The headline at the left and the subline at the right, bottom-aligned on a shared baseline, at least 48 px apart. The subline is Soft Ink, at most 30ch, right-aligned when beside the headline and left-aligned when stacked under it.

### Arm card
One link per arm; the whole card is the target. Accessible name: "Enter Labs, labs.morad.com".
- **Label row.** Outside the shell, on the wall, inset 10 px to line up with the panel: the accent dot and the arm name in Label type at the left; the action ("Enter Labs" plus ↗) in Action type at the right. 12 px above the shell.
- **Shell.** Shell Black, 20 px radius, 10 px bezel, 4:3 (square below 1024 px), with the caught edge along its top. An accent layer waits just below it, clipped by the shell.
- **Panel.** Panel Black, 12 px radius, holding the visual. It never changes color, so the visual and its tag keep their contrast in every state.
- **Tag.** "Sample" or "Concept" in Tag type, Quiet Ink on a Panel Black chip, 12 px from the left and 10 px from the top of the panel, inside the part of the card that shows above the fold. On phones it becomes a caption under the thumbnail.
- **Hover (fine pointers only).** The card lifts 16 px and the tilted card straightens (240 ms in, 200 ms out, `--ease-out`). The accent layer slides up to fill the bezel. Where the card is at least 290 px wide, the action text slides up and out and the subdomain slides in, in Data type. The arrow moves 2 px up and right in 160 ms. The Labs strokes lean 14 degrees; the Robotics wireframe turns Robotics Yellow. The light in the name takes the arm's color over 400 ms.
- **Focus.** The same end state, at once, with no lift: the double ring sits 10 px outside the card over a 10 px Wall Black band, the card is raised above its neighbors and straightened so the ring is never covered.
- **Press.** The shell scales to 0.985 (0.97 as a phone row) over 120 ms and the fill appears. Press is what touch gets in place of hover, and the light takes the arm's color while pressed.
- **Placeholder visuals.** Labs: the letter L in a field of short strokes. Studio: an empty frame with crop marks and a stepped tone ramp. Robotics: a raw room in one-point perspective with a wireframe of the finished interior. All three are drawn in SVG in neutral greys and are placeholders.

### Skip link
"Skip to the three arms" is the first tab stop: a Lamp Paper pill with Wall Black text, 16 px from the top-left corner, off screen until it has keyboard focus. Its target, the card list, takes focus without showing a ring, because it is a place and not a control.

### Focus ring
A double ring that reads on any ground: a 2 px Warm Paper Ink outline 4 px out, over a 4 px Wall Black band. It appears on `:focus-visible` only and is never animated. Cards widen it to 10 px (4 px as phone rows); nav links narrow it to a single ring.

### Text selection
Lamp Paper background with Wall Black text.

## Do's and Don'ts

### Do:
- **Do** draw light as vertical bars: a 2 px line every 4 px at 1x and a 1.5 px line every 3.5 px on dense screens, with the gap at half brightness.
- **Do** keep the content column at `min(1312px, 50svh * 2.9372)` so every block ends on the name's right edge, and update 2.9372 if the wordmark outline is regenerated.
- **Do** start every entrance from a visible, readable state. Only the subline may start from 0 opacity.
- **Do** read hover from an element that does not move, and keep hover styles inside `@media (hover: hover) and (pointer: fine)`.
- **Do** show the focused state at once: `transition: none` on `:focus-visible`, and no curtain on keyboard activation.
- **Do** give every motion a reduced-motion form that is a finished still: no translation, rotation or scale, color and opacity changes at 160 ms.
- **Do** build the first paint from HTML and CSS only, and let WebGL take over from it in one frame on desktop pointers.
- **Do** keep every target at least 44 px tall, extending the hit area invisibly when the control is smaller.
- **Do** mark anything that is not real with `data-placeholder` in code or a visible "Sample" or "Concept" tag on the page.
- **Do** use the three curves and seven durations in `tokens.css`; exits use 200 ms, entrances 240 ms.

### Don't:
- **Don't** set text on an accent ground or use an accent as a text color.
- **Don't** show more than one arm's accent at strength at a time, and don't dim the other two cards.
- **Don't** color anything at rest beyond the three dots and the three gels.
- **Don't** add a fourth easing curve, and don't use `ease-in`.
- **Don't** animate the focus ring or anything else in response to the keyboard.
- **Don't** draw light as a smooth glow, a mesh gradient or a blur; and don't add drop shadows.
- **Don't** place text over the lit letters, and don't let the falling light behind text exceed the cap.
- **Don't** load the WebGL scene on touch devices, with Save-Data, or with reduced motion.
- **Don't** let anything move on its own for more than a few seconds: the light settles after 5 s without activity and stops while off screen or in a background tab.
- **Don't** delay or intercept a card's navigation for the sake of an animation.
- **Don't** add a second hairline, a second tilted element, or a second typeface per role.
- **Don't** put an invented number, date, client or claim on the page. The only number in this hero is the real time in Cairo.
