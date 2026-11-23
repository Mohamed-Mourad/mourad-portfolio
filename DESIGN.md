---
name: Morad
description: The name "Morad" cut through a near-black wall as striated light, with three type-led doors standing in the light that falls from it, each printed over its arm's engraved world.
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
  robotics-dim: "#ffb41f"
typography:
  headline:
    fontFamily: "Instrument Serif, Georgia, 'Times New Roman', serif"
    fontSize: "clamp(3.75rem, 6.7cqw, 5.5rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.02em"
  card-name:
    fontFamily: "Instrument Serif, Georgia, 'Times New Roman', serif"
    fontSize: "3.5rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.02em"
  card-line:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.45
  nav:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  action:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1
  data:
    fontFamily: "Geist Mono, ui-monospace, 'SF Mono', Menlo, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  card: "0px"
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
    padding: "0 4px 0 5px"
    height: "44px"
  clock:
    textColor: "{colors.ink-soft}"
    typography: "{typography.data}"
  subline:
    textColor: "{colors.ink-soft}"
    typography: "{typography.data}"
  arm-card:
    backgroundColor: "{colors.bg-1}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "24px"
  arm-card-name:
    textColor: "{colors.ink}"
    typography: "{typography.card-name}"
  arm-card-line:
    textColor: "{colors.ink-soft}"
    typography: "{typography.card-line}"
  arm-card-host:
    textColor: "{colors.ink}"
    typography: "{typography.data}"
  creature-band:
    height: "240px"
    width: "100%"
  skip-link:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.black}"
    typography: "{typography.action}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
  placeholder-badge:
    backgroundColor: "{colors.bg-2}"
    textColor: "{colors.ink-soft}"
    padding: "6px 10px"
---

# Design System: Morad

Recorded from the built morad.com hero after its revision (`apps/morad/app/_hero/`, `apps/morad/app/layout.tsx`, `packages/ui/src/`, `packages/three/src/`, `packages/creatures/src/`). Scope: the masthead, the statement and the three arm cards, each printed over its creature's world. Nothing below the cards exists yet. Where this file and the code disagree, the code is right and this file is stale.

## Overview

**Creative North Star: "The Name Is the Window"**

The page is a near-black wall. The name "Morad" is cut through it at the scale of a newspaper masthead, as wide as the content column, and the only light on the page is what comes through its five letters: fine vertical bars of paper-white light inside the letters, and columns of the same light falling straight down from their stems onto everything below. Under the name sits one dateline row (a sentence of links, the live time in Cairo, a Contact pill) closed by a single hairline, then one statement, then three doors standing in the falling light, one per arm.

The system is dark only (`color-scheme: dark`, no theme toggle) and deliberately sparse: one material, one hairline, three families of type. The doors are made of type: an arm's name, one line on what it does, and where the link goes. The type is printed over the arm's world, like letterpress over an engraving: an octopus's seabed for Labs, a butterfly's clearing for Studio, a spider's workbench for Robotics, engraved in the same striated light and filling the card to its edges. The creature lives in the card's foot; above it the world carries on behind the text and darkens there by its own light (the dark water, the canopy's shade, the bench lamp's falloff), never by a pasted gradient. The light that falls from the name passes through the card over the world and a little way beyond. Color is almost absent. At rest the page carries three 6 px dots of color and, as the one stated exception, the three worlds in their own palettes. An arm's color wakes only while that arm is pointed at, focused or pressed, as a border of small grid cells around its card and a warmer light inside it. The light in the name is paper-white at every moment.

The page is finished at first paint. The server-rendered HTML and CSS draw the complete lit hero, a still made of gradients and a mask, with no script; the only images are the three world stills, one per card. On desktop pointers a WebGL layer later draws the same picture in the same place and adds one thing: near the pointer, the bars of light in the name brighten and thicken. Each card's world replaces its still in the same state, in one frame, and from then on its creature roams while the card is on screen: quietly, at 30 fps, and at full rate only while its card is hovered or focused. Off screen, in a hidden tab, and on touch after 20 s without a gesture, nothing runs. Apart from the roaming creatures, when nothing is being pointed at, nothing on the page is animating.

**Key Characteristics:**
- One light source, one material: vertical bars of paper-white light, in the letters, falling from them, and passing through each card.
- A masthead, not a centered hero: name, dateline, statement, three ways in, all on one left edge.
- Doors, not screens: the cards are type printed over their arm's world, and they show nothing they do not have.
- Color has one job: three dots (and the worlds' own palettes) at rest, one arm awake at a time.
- Serif for the name, the statement and the arm names; mono for facts; sans for the sentence nav, the card lines and actions.
- Light changes; objects do not move. Nothing lifts, tilts, fills or scales except the Contact pill under a press. The creatures are the one thing alive: they roam while their card is on screen, and they answer the text only with light.
- Complete without JavaScript, without WebGL, and with reduced motion. Nothing runs off screen or in a hidden tab.

### Motion grammar

Motion is brightness first. Almost nothing changes position.

- **Curves.** Exactly three, defined in `packages/ui/src/tokens.css`, and no others may be added: `--ease-out` `cubic-bezier(0.23, 1, 0.32, 1)` for anything entering or answering the visitor; `--ease-in-out` `cubic-bezier(0.77, 0, 0.175, 1)` for something on screen that changes size (the handoff curtain); `--ease-soft` `cubic-bezier(0.32, 0.72, 0, 1)` for the light coming up on load. The CSS keyword `ease` is used for small color and opacity changes. Scroll-linked values are linear. Values drawn in the canvas and the shader approach their targets exponentially in code.
- **Durations.** `--dur-press` 120 ms, `--dur-fast` 160 ms, `--dur-exit` 200 ms, `--dur-base` 240 ms, `--dur-slow` 400 ms, `--dur-entrance` 700 ms, `--dur-ignite` 1100 ms. Entering a hover state uses 160 ms for small changes (underline, pill fill, arrow); leaving uses 200 ms. Exits are faster than entrances.
- **Entrance from a visible state.** On load the light in the letters comes up from 0.22 of its resting opacity over 1100 ms on `--ease-soft` (the shafts from 0.03 to their resting 0.13). The two headline lines start at 0.45 opacity and rise 12 px and 10 px over 700 ms, delayed 80 ms and 160 ms. The cards start at 0.4 opacity and rise 28 px over 700 ms, delayed 380, 440 and 480 ms. Only the subline starts from 0 (600 ms, delayed 300 ms, 6 px). The nav, clock and pill do not animate. All of it is CSS keyframes with `animation-fill-mode: backwards`, so it runs from the first frame without script, and it ends at 1180 ms.
- **One pointer interaction on the name.** In the live scene, within a Gaussian radius around the pointer (sigma 150 px), the bars in the name brighten by up to 30% and the lit part of each bar thickens from 43% to 55% of the period. The position follows the pointer smoothly (`1 - exp(-6 * dt)` per frame) and the effect fades in and out with a 100 ms time constant, about 300 ms to complete, as the pointer arrives or leaves the window. Nothing else in the name moves: no shimmer, no lamp, no lean, no color.
- **The grid border.** Pointing at a card wakes a border of small cells around it (see Components): it ripples in from where the pointer entered, shimmers slowly, rests after 5 s without pointer movement, and fades out in 200 ms when the pointer leaves.
- **The creatures roam.** Once its world is live, a creature roams while at least 20% of its card is in view (60% on touch), drawing at 30 fps: a frame only when 31 ms or more have passed, with every rate per second, so the motion is the same in fewer frames. Roaming eases in when a world first goes live (the simulation's time scale rises from 0 to 1 over 1.0 s, smoothstep); resuming after a pause does not ease. Below that share of the card in view, off screen or in a hidden tab, it pauses and resumes exactly where it was. More than one creature may roam at once.
- **Awake.** Hovered or keyboard-focused, a card's creature runs at the display's full rate. The grid ripple leads and the creature follows: it receives its input 140 ms after the pointer enters (leaving sooner never wakes it) and makes its larger moves after the ripple settles at 580 ms. Keyboard focus wakes it at once, as if the pointer rested at a fixed focus point, for 5 s; then, or on blur or leaving, it goes back to roaming. At most one creature is awake; waking a card returns any other to roaming. How each creature looks and moves is a port of the founder-approved world prototypes and is not restyled here.
- **Touch sleep.** On touch, 20 s without a scroll, touch or pointer event puts the creatures to sleep: each finishes what it is doing (the butterfly holds its next perch, the spider finishes its task and stands, the octopus goes home to its jar), then its loop stops on its last frame, within 6 s at most. Any scroll or touch wakes them to roaming.
- **The winks.** Each creature answers its card's name once, with light only, while the card is hovered: the butterfly's sun warms the letters it passes, the spider's turret scans the letter its laser has held for 0.6 s (beam and corner brackets, 1.6 s), the octopus's lantern lights the letters it passes. A lit letter brightens from Warm Paper Ink to Lamp Paper and a soft glow of the arm's accent rises behind it (`text-shadow: 0 0 12px`, at most 0.45 of the accent), fading in and out at `1 − e^(−10t)`, about 0.3 s; the letter itself never takes the accent. At most one text interaction per card every 20 s.
- **Hover is read from the thing that does not move.** Card hover is matched on the list item, which holds the link and its border canvas. Hover styles exist only inside `@media (hover: hover) and (pointer: fine)`.
- **Keyboard focus is never animated.** On `:focus-visible` a card's outline and its grid border appear at once, in their settled state, and leave at once. Activating a card from the keyboard navigates with no curtain.
- **Nothing runs that is not seen.** There is no smooth-scroll library and no scroll-trigger library. The WebGL scene draws on demand and stops when the pointer stops. The grid loop runs only while a grid is changing. The creatures are the one loop on a resting page, and only while their card is in view (30 fps, or full rate hovered). All of them stop while their subject is off screen, and the scene and the creatures also stop in a hidden tab.
- **Scroll.** Where the page can scroll, a passive scroll handler maps two values at most once per frame, linearly: the statement rises up to 28 px, and the live scene's light falls from 1 to 0.88 (it recedes only slightly, so the name is still the brightest thing with the cards in full view). The statement never fades. Nothing is pinned.
- **Handoff.** A click or tap on a card never delays the link. The curtain, which is the bare wall with the name's columns of light on it in that arm's color, opens from the card's own box to the full viewport (480 ms, `--ease-in-out`) while the masthead, statement and cards fade out in 200 ms. If the navigation has not committed after 1.2 s, the curtain fades out in 200 ms and the page is given back.
- **Reduced motion is a designed still.** With `prefers-reduced-motion: reduce` the hero is fully lit from the first frame; the headline, subline and cards fade together from 0.6 over 300 ms with no movement; the arrow does not nudge; the grid border is one fixed grid that fades in and out in 160 ms on hover and appears at once on focus; the clock dot does not pulse; the pill does not scale; the page starts with motion stopped unless the visitor chose otherwise (each card shows its creature's centre pose, the still); no creature roams, and its world is mounted only when the pointer comes within 160 px of a card or it is focused, then draws one frame per change (its awake pose, lit at the focus point, on hover or focus; its rest pose on leave; pointer moves do not redraw); no letter moves or lights; on touch the still stays and nothing mounts; and neither the WebGL scene nor the scroll and handoff script is loaded.

### What is provisional

- **The wordmark typeface.** The name is set in Instrument Serif 400 and shipped as outlines generated by `packages/ui/scripts/make-wordmark.mjs` into `packages/ui/src/wordmark-path.ts`. It is provisional until the founder signs off. Changing it means changing one font path and rerunning the script; the measure constant below and the letter-stem gradient change with it.
- **The headline and the subline.** "One team. Three ways to *build*." and "Labs, Studio, Robotics. One senior team in Cairo." are placeholder copy.
- **The three card lines.** The one line on each card saying what the arm does is placeholder copy, built only from `CLAUDE.md` and `PRODUCT.md`.
- **The world stills.** Each is generated from its live world at its seeded warm-up (butterfly 4 s, spider 6 s, octopus 8 s) by `scripts/creature-stills.mjs`, 1024 by 512 CSS px, and is regenerated whenever a creature, its world, a token it reads or the band changes. They are never drawn by hand.
- **The accent values.** The three arm accents are starting values, not yet confirmed.

Placeholder copy carries a `data-placeholder` attribute with a short label. It is never outlined or tagged on the page. In development builds only, a small fixed badge counts and lists it (see Components).

### Stop motion

- **One control for the page, in the hero's voice.** "Stop motion" / "Stopping…" / "Play motion": the subline's last line, Geist Mono 13 px in Quiet Paper Ink with a 6 px square (stop) or triangle (play) mark, a 44 px hit area and a 2 px Lamp Paper focus ring; before the cards in the tab order; a real button whose name follows its state (no `aria-pressed`); a polite status line says "Motion stopped." / "Motion playing.". A boot script applies the stored choice (`localStorage` `morad:motion`) or reduced motion before first paint; without script it is hidden, because nothing moves.
- **Stopping is the creatures' own.** Each finishes or abandons what it does and goes to the centre of its card by its own locomotion, no faster than its prototype ever moves (the butterfly flies to the centre daisy and folds its wings; the spider walks to the bench centre, faces you, its eyes dim, the arm parks; the octopus leaves its jar or cover and crawls to the centre of the sand); then every loop stops and the last frame stays. Within 4 s (6 s from the octopus's jar). Under reduced motion it is one cut.
- **While stopped** nothing moves, hover and focus included; the grid border still answers. Nothing mounts: the still is the centre pose. Play eases roaming back in over 1 s.

## Colors

A near-black ground, warm paper-white ink and light, and three arm accents held almost entirely in reserve.

### Primary
- **Lamp Paper** (`paper`, #f4f4f1): the color of the light. It fills the bars in the letters and the shafts through `--lamp`, a registered color property whose value is always Lamp Paper, and it is the light inside each card at rest. Also the 10% caught edge along the top of each card, the fill of the Contact pill on hover and press, the skip link, the text selection and the caret.

### Secondary
The three arms are equals; none is "the" brand color.
- **Labs Blue** (`labs`, #2f6bff), **Studio Coral** (`studio`, #ff6a4d), **Robotics Yellow** (`robotics`, #ffd21f): each appears as the 6 px dot before its arm's subdomain, and as the accent stop of its creature's color ramp (read from the token, so the creature always matches its dot). Behind a letter its creature lights, it is the glow (at most 0.45 opacity), never the letter. While its arm is awake it also colors that card's grid border, the 2 px focus outline and the 1 px press line. On the way out it colors the bars of the handoff curtain (34% of the accent over Wall Black on the lines, 12% between).
- **Robotics Amber** (`robotics-dim`, #ffb41f): the three faintest levels of the Robotics grid border. Yellow turns olive at low opacity on a dark ground; amber holds its hue. It is used nowhere else.

### Neutral
- **Wall Black** (`bg-0`, #0c0c0d): the page ground and the browser theme color. `black` is the same value under the name used for text on Lamp Paper and for the dark band of the focus ring.
- **Shell Black** (`bg-1`, #121212): the ground of each arm card, one step up from the wall, and the darkest value of every world: where a world is darkest it is the card, so the world needs no fade at the card's edges and a card taller than its still shows no seam.
- **Panel Black** (`bg-2`, #161618): defined in the tokens. Nothing on the production page uses it now; it is the ground of the development-only placeholder badge.
- **Hairline** (`rule`, #26262a): the one decorative rule under the dateline. Not a control boundary.
- **Control Border Grey** (`border-control`, #6f6e69): the 1 px border of the Contact pill at rest.
- **Scrollbar Grey** (`scrollbar`, #3a3a40): the scrollbar thumb, on a Wall Black track.
- **Warm Paper Ink** (`ink`, #ecebe6): the headline, nav links, arm names, subdomains and arrows, the clock's time and dot, and the outline of the default focus ring.
- **Soft Ink** (`ink-soft`, #b9b8b2): the mono subline, the clock's "Cairo" label and each card's line, all of which sit where light falls.
- **Quiet Ink** (`ink-quiet`, #8f8e88): the commas between nav links.

### Named Rules
**The Three Dots Rule.** At rest, on a device with a hovering pointer, the only color on the page is three 6 px dots, one before each arm's subdomain, with one stated exception: each card's world carries its own palette (the octopus and its water in blue, the butterfly and its flowers in coral, the spider and its arm in yellow, each creature's ramp ending in its arm's accent). On touch there is no hover, so after a card has first come into view its grid border stays as a faint, still frame at its two lowest levels; that is the only other color a resting page may carry.

**The Color Wakes With an Arm Rule.** An arm's color appears only while that arm is under the pointer, under keyboard focus or being pressed, and only in two places: the grid border around its card, and its card's own light, which rises from 0.22 to 0.4 opacity and takes 30% of the accent (0.14 to 0.3 when the cards are stacked). The other two arms stay at rest and are never dimmed.

**The Paper Light Rule.** The light in the name and on the wall is Lamp Paper at every moment. It never takes an arm's color, in the still or in the live scene. There are no gels and no tint.

**The No Text on Accent Rule.** No text is set on an accent ground, and no accent is used as a text color. Text is Warm Paper Ink or Soft Ink on Wall Black, Shell Black or a world held under its caps in every state; a lit letter brightens to Lamp Paper, with the accent only as the glow behind it.

**The Equal Brightness Rule.** The three accents are matched by brightness, not by opacity. The grid border gives each arm its own opacity ramp: blue, the darkest, runs highest; yellow, the lightest, runs lowest and hands its faint levels to Robotics Amber.

**The Field Cap Rule.** Light that falls behind text is limited so the text stays readable. In the shader the falling light is clamped to 0.17 of Lamp Paper over Wall Black; in the still the shafts are a layer at 0.13 opacity (0.2 below 1024 px). No hero light is drawn inside a card. Under each card's text the world itself is capped, by its own light model and, as a hard ceiling, a soft-kneed limiter in its lines pass, at a luminance of 0.20 under the name, 0.05 under the line and 0.09 under the subdomain row (measured at the brightest pixel within 4 px of what the text draws); at the cap the text keeps at least 3.5:1, 5.3:1 and 6.3:1. No text is ever placed over the lit letters of the name.

## Typography

**Display Font:** Instrument Serif 400, roman and italic (with Georgia, Times New Roman, serif)
**Body Font:** Geist Sans (with system-ui, sans-serif)
**Label/Mono Font:** Geist Mono (with ui-monospace, SF Mono, Menlo, monospace)

**Character:** An editorial serif speaks three times, as the name, as the statement and as the name on each door; a grotesk carries the things a visitor reads next or clicks; a mono carries facts. All three are self-hosted: Geist from the `geist` package, Instrument Serif through `next/font/local` with `display: swap` and a metric-adjusted Times New Roman fallback. No other family or weight is loaded.

### Hierarchy
- **Wordmark** (Instrument Serif 400 roman, outlines): not live text. One path, aspect 2.9372 to 1, as wide as the measure and capped at 50svh tall (about 1312 by 447 px in a 1440 by 900 px window; capped at 36svh on short landscape screens). It is used as a mask over the bars of light, so it renders before any font loads.
- **Headline** (Instrument Serif 400, `clamp(3.75rem, 6.7cqw, 5.5rem)`, sized from the measure so it stays on one line when the measure narrows, line-height 1, tracking -0.02em, `text-wrap: balance`): the statement. Below 1024 px it is `clamp(2.5rem, 11.2vw, 4.5rem)` and each sentence takes its own line; on short landscape screens it is `clamp(2rem, 5vw, 2.75rem)` on one line.
- **Card name** (Instrument Serif 400, 3.5rem, line-height 1, tracking -0.02em): the arm's name, the first thing in its card. 2.75rem below 1280 px, 2.5rem below 1024 px, 2.25rem below 700 px. Set as one box per letter, hidden from assistive technology, with the whole name kept as screen-reader text, so its creature can light a letter while the link's accessible name stays "Enter Labs, …".
- **Card line** (Geist Sans 400, 0.9375rem, line-height 1.45, at most 34ch, balanced, Soft Ink): the one line on what the arm does. 0.875rem below 700 px.
- **Nav** (Geist Sans 400, 1rem, line-height 1.5): the sentence nav, in sentence case.
- **Action** (Geist Sans 500, 0.875rem): the Contact pill (line-height 1), the skip link (line-height 1.5) and the ↗ on each card (line-height 1.25rem).
- **Data** (Geist Mono 400, 0.8125rem): the clock (line-height 1.5, tabular figures), the subline (line-height 1.6, at most 30ch, balanced) and each card's subdomain (line-height 1.25rem, Warm Paper Ink).

### Named Rules
**The One Italic Rule.** Italic is used on exactly one word of the headline ("build"). The period after it stays roman. The italic is the emphasis, so the word gets no other treatment.

**The Shared Baseline Rule.** When the subline sits beside the headline, its last line shares the headline's baseline. The lift is computed from the two fonts' metrics (`max(0px, headline size * 0.168 - 0.523em)`), not nudged by eye, so it holds at every headline size.

**The Mono Is for Facts Rule.** Mono carries the clock, the subline and the subdomains, in sentence case or lower case as written. There is no uppercase tracked label anywhere in the page's own type; the one upper-case mono word is a creature's state readout, drawn inside its canvas only while it is awake. Mono is never used for the nav, an arm's name or a call to action.

**The Name Leads Rule.** A card begins with its arm's name. No small labeled row sits above it; the subdomain row is the last line of text, so the card reads in its natural order: what it is, what it does, where it goes.

## Layout

**The Measure Follows the Name Rule.** The content column is `min(1312px, 50svh * 2.9372)` wide plus two gutters, where 2.9372 is the wordmark's aspect ratio. On a short screen the name is capped at half the viewport height, and the whole column narrows with it, so the dateline, the statement and the cards always end on the name's right edge. The column is never wider than 1312 px and is centered. The one exception is a short landscape screen, where the name is capped at 36svh and the column keeps its width.

**The Border Lives in the Gap Rule.** A card's grid border is drawn outside the card, so the space around every card is kept clear for it: about 17 px on each side. Column gaps are 48 px and 40 px, stacked rows are 40 px and 48 px apart, and the phone gutter is 24 px so a border clears the screen edge.

Spacing uses a 4-unit scale: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 px (`--space-4` to `--space-128`).

Vertical structure, top to bottom:

- The top block (name, dateline, statement) is at least `100svh - peek` tall, so the cards show a fixed amount above the fold. `svh` is used so mobile browser chrome never crops them.
- The wordmark starts 24 px from the top. The dateline sits 8 px under it with 8 px beneath, then the hairline.
- The statement is pushed to the bottom of the top block (`margin-top: auto`, at least 48 px above it), so on tall screens the open space between the dateline and the headline is where the falling light is seen. 32 px separates it from the cards.
- The cards are three equal columns that share four row tracks through CSS subgrid (name, line, subdomain, band), so names, lines, subdomain rows and creature bands align across the three cards whatever the length of their copy. The creature band is 240 px tall at every width, 8 px under the subdomain row, and bled to the card's left, right and bottom edges; the world behind it fills the whole card. The hero ends 64 px below them.

Everything is left-aligned to one edge except the right-hand group of the dateline and the subline, which are set against the right edge of the measure in line with each other. Nothing breaks the grid.

### Responsive behavior

| Condition | What changes |
| --- | --- |
| 1280 px and up | Gutter 64 px. Peek 184 px. Cards three across, 48 px gap, 24 px padding, name 3.5rem, creature band 240 px. Headline on one line with the subline at its right. |
| Below 1280 px | Gutter 40 px. Peek 196 px, so the fold falls under the subdomain row. Card gap 40 px. Card name 2.75rem. |
| Below 1024 px | Gutter 32 px. Peek 328 px. Headline switches to its smaller clamp and breaks into its two sentences; the subline moves under it, left-aligned, 16 px below; statement padding 32 px. The cards stack, one per row at full width, 40 px apart: three columns would be too narrow to hold a subdomain on one line. Card name 2.5rem; the creature band stays 240 px, under the card's text, and a wider card shows more of the world at its sides, never a larger creature. Each card now spans the whole name, so its light shows all of the name's columns and is quieter (0.14 at rest, 0.3 awake). The shafts are brighter (0.2) because the gap under the name is taller. |
| Below 700 px | Gutter 24 px. Peek 316 px. Top padding 16 px. The dateline becomes two rows: the sentence nav, then the clock at the left and the Contact pill at the right in a row at least 44 px tall that wraps at large text sizes. Statement padding 24 px, and 24 px between the statement and the cards. Cards 48 px apart, 16 px padding, name 2.25rem, line 0.875rem; the creature band stays 240 px and its readout moves to 16 px from the edge. The first card's still is the largest thing on the first screen, so it loads eagerly. The hero ends 48 px below the cards. |
| Below 480 px | The bars become a 1 px line every 3 px at every pixel density, so the small name's thin strokes hold at least three bars and the period is a whole number of device pixels at 2x and 3x. |
| Landscape and under 500 px tall | The name is capped at 36svh and the column keeps its full width. The dateline and the statement keep their one-row desktop form, and the headline uses its smallest clamp with the two baselines aligned by the browser (`align-items: last baseline`). |
| 2 device pixels per CSS pixel and up | The bars change from a 2 px line every 4 px to a 1.5 px line every 3.5 px (above 480 px wide). |
| No hovering fine pointer (touch) | No WebGL scene in the name and no hover styles. Each card's grid border ripples once when the card is first 60% in view, then holds as a faint, still frame. Nothing creature-related loads before the first scroll or touch; after it, each world goes live and its creature roams while its card is at least 60% in view, with no input (a tap navigates), and all of them sleep after 20 s without a gesture. With reduced motion the stills stay and nothing mounts. |

DOM order equals visual order at every width: skip link, wordmark, nav links, clock, Contact, headline, subline, cards (Labs, Studio, Robotics).

## Elevation & Depth

There are no drop shadows. Depth comes from light: the wall is dark, the letters are openings in it, and things below are lit from above.

### The bars of light

One material, used for the letters, the shafts, the light in each card and the handoff curtain.

- **Geometry.** Vertical bars. One bright line per period: a 2 px line every 4 px at 1x, a 1.5 px line every 3.5 px on dense screens, and a 1 px line every 3 px on any screen narrower than 480 px. In the shader the period (3.5 CSS px) is snapped to a whole number of device pixels, never fewer than 2, because a fractional period beats into moiré.
- **Level between bars.** In the letters and the shafts, half the brightness of the line (50% of the lamp color), never black. In a card's light the gaps are clear, so the card's ground shows between the lines. On the curtain the lines are 62% of the arm's accent over the wall and the gaps are the bare wall; the bars are masked to the name's stems, so it is columns of colored light, never a field of color.
- **In the letters.** The bars are masked by the wordmark outline, with a slight darkening at the top of the letters (18% Wall Black fading out by 88% of the height) so the name is brightest toward its foot.
- **Falling from the letters.** The shafts are the same bars, masked to columns that sit exactly under the letters' stems (a gradient generated from the outline, each column feathered by 0.55% of the wordmark's width) and fading down the page over 62svh. Resting opacity 0.13, or 0.2 below 1024 px.
- **Under each card.** See "The card's light" under Components: it never covers a card.
- **Live only.** The WebGL scene draws the same picture and adds what a still cannot: each bar has its own fixed brightness (85 to 100%), the inner edges of the letters are lit from one fixed direction, up and to the right, and shaded on the opposite side (a 2 px effect), a static film grain is added, the falling light always reaches at least as far as the cards, and the bars answer the pointer (see Motion grammar). The falling light is clamped (see the Field Cap Rule). Nothing in the scene moves on its own.

### Still and live

- **The still** is the server-rendered hero: CSS gradients and one inline SVG mask, no image file for the light. It is the first paint and it is complete. The worlds in the cards have stills of their own (see Creature world under Components).
- **Touch devices get the still and no WebGL, by design.** The live scene is requested only when the device has a hovering fine pointer, has not asked to save data, reports more than 2 GB of memory where it reports any, and can create a WebGL context. On a dense phone screen the vector name is sharper than a texture. Touch devices still load the scroll and handoff script and the grid borders, which are requested at the same moment as the scene.
- **The swap is one frame, not a crossfade.** The live scene is never requested before 1200 ms, after the scripted entrance has ended, and then waits for idle. When its first frames are drawn the still's letters are hidden in the same frame; two half-faded layers of light are visibly darker or brighter than one. The shafts of the still fade out over 400 ms. The canvas fades only on the way out. The light inside the cards is always the CSS layer; the live scene does not replace it.
- **Failing safe.** If the WebGL context is lost, or the median frame over the first two seconds is slower than 40 ms even after dropping to a device pixel ratio of 1, the canvas fades out and the still remains.

### Shadow Vocabulary
- **Caught edge** (`box-shadow: inset 0 1px 0 color-mix(in srgb, var(--paper) 10%, transparent)`): the top edge of each card catches the falling light. The only decorative shadow in the system.
- **Press line** (`box-shadow: inset 0 0 0 1px var(--accent)`, added to the caught edge): a 1 px line in the arm's color just inside a card while it is pressed.
- **Focus band** (`box-shadow: 0 0 0 4px var(--black)`): the dark inner band of the default focus ring. See Components.

### Named Rules
**The Light Is the Depth Rule.** Surfaces are flat. Nothing floats on a drop shadow or a blur. A card is separated from the wall by one step of tone (Wall Black to Shell Black), by its caught edge, and by the light that passes through it.

**The Striations Never Smooth Rule.** Light is always drawn as bars. There is no smooth glow, mesh gradient or soft bloom anywhere in the system; even the handoff curtain is bars.

**The Light Passes Through Rule.** Light is never boxed, and it never covers a card. The columns that fall from the name pass behind the cards and show again only as a 28 px tail under each card's foot, like light under a door. It never fills a rectangle of its own.

## Shapes

- **Square corners.** The arm cards have no radius, no border and no bezel (radius 0). A card is a flat rectangle of Shell Black.
- **Small square cells.** The grid border is built from 5 px squares with no radius, 2 px apart.
- **Pills** (999 px) for the two controls that are not cards: Contact and the skip link.
- **Circles** only as 6 px dots: one before each arm's subdomain in its accent, one before the clock in Warm Paper Ink.
- **One hairline** (1 px, Hairline) closes the dateline. There are no other rules, dividers or card borders.
- **Arrows are typed characters.** A card's subdomain row ends in ↗ because the arm sites are separate origins.
- **Development only:** the placeholder badge has a 6 px radius and a 1 px Hairline border.

## Components

**The Doors Show Nothing They Do Not Have Rule.** A card contains only what is true today: the arm's name, one line on what it does, where the link goes, and the arm's world with its creature. There is no device frame, no drawn stand-in, no "Sample" or "Concept" tag and no image other than the world's own generated still.

### Wordmark link
The name is the home link (accessible name "Morad, home") and the second tab stop. It is a block exactly the size of the outline, filled with the bars of light. It has no hover state of its own; in the live scene its bars answer the pointer. Focus shows the default double ring. In Windows high contrast mode the masked fill is replaced by solid `CanvasText` so the name does not vanish.

### Dateline
One row directly under the name: the sentence nav at the left; the clock and the Contact pill at the right, 24 px apart; one hairline beneath.

### Sentence nav
- **Style:** "Labs, Studio, Robotics, About" set as a sentence in Nav type. The commas are Quiet Ink, tucked against their word, and hidden from assistive technology.
- **Hit area:** each link is at least 44 px tall, with 5 px and 4 px of side padding.
- **Hover and press:** a 1 px underline, 0.32em below the baseline, fades in over 160 ms and out over 200 ms.
- **Focus:** a single 2 px Warm Paper Ink ring 1 px outside the link, with no dark band, so it never covers the neighboring link. While a link shows its ring, its comma is hidden; nothing shifts.

### Cairo clock
A 6 px Warm Paper Ink dot, "Cairo" in Soft Ink, and the time in Warm Paper Ink, in Data type with tabular figures and a reserved width of 5ch. The time is the real local time in the `Africa/Cairo` zone, 24-hour, in a `<time>` element, written by an inline script before first paint and updated on the minute. The dot dips to 0.35 opacity once over 600 ms when the minute changes, never on the first reading. Without JavaScript the time is hidden and the place remains. The label reads "Local time in Cairo" to assistive technology.

### Contact pill
- **Shape:** a ghost pill at least 36 px tall (it grows with the text size) with 16 px side padding and a 1 px Control Border Grey border; an invisible extension gives it a 44 px tall hit area.
- **Hover and press:** fills Lamp Paper with Wall Black text and a matching border, 160 ms in and 200 ms out. On press it scales to 0.97 over 120 ms (no scale with reduced motion).
- **Focus:** the default double ring.

### Statement
The headline at the left and the subline at the right, bottom-aligned on a shared baseline, at least 48 px apart. The subline is Soft Ink, at most 30ch, right-aligned when beside the headline and left-aligned when stacked under it.

### Arm card
One link per arm; the whole card is the target. A flat, square-cornered rectangle of Shell Black with 24 px padding (16 px below 700 px) and the caught edge along its top. Accessible name, read from its content with visually hidden words: "Enter Labs, [its line], labs.morad.com".
- **Layers.** The card is its own stacking context: the world at the back (under everything, filling the card), then the card's caught top edge and press line (`::after`, over the world), then the text. The hero's light is not drawn inside the card; its tail falls below the card's foot. The world never draws in front of the text, so the text stays a real, selectable link and every pointer event lands on it.
- **Name row.** The arm's name in Card name type, Warm Paper Ink, one box per letter (see Typography). It is the first thing in the card.
- **Line row.** One line on what the arm does in Card line type, Soft Ink, 12 px under the name (8 px below 700 px). Placeholder copy.
- **Subdomain row.** 16 px under the line (12 px below 700 px): a 6 px dot in the arm's accent, 8 px, the subdomain in Data type, 8 px, then ↗ in Action type. If the subdomain must wrap at large text sizes it breaks before a dot, and the accent dot and the arrow stay on its first line.
- **Creature band.** The card's foot, 240 px, marked `data-creature-slot` and hidden from assistive technology. It draws nothing itself: it is the frame the world's camera is set in (see Creature world below).
- **Hover (fine pointers only).** The grid border wakes; it is the hover frame. The card's light does not change. The ↗ moves 2 px up and right, 160 ms in and 200 ms out. Nothing lifts, fills, tilts or swaps, and the name's light does not change.
- **Focus.** The same grid, at once, plus a 2 px solid outline in the arm's accent on the card's own edge (offset 0), in place of the default double ring. The outline is CSS, so focus is unmistakable before the grid script has loaded.
- **Press.** In CSS, with no script: the press line appears. With script, the grid pulses. The card does not scale.
- **High contrast.** In forced-colors mode each card gets a 1 px `CanvasText` border.

### The card's light
A layer behind each card's content (`.card::before`), not a box of its own.
- **Material.** The bars of light: Lamp Paper lines with clear gaps, at the page's bar line and period.
- **Where it falls.** Masked by the same letter-stem gradient the shafts use, stretched across the whole card row and shifted to the card's place in it, so each card shows the columns that actually cross it and the three cards differ. When the cards are stacked, each spans the whole name and shows all of its columns.
- **Where it falls.** Never over a card's content: not the world, the creature or the text (founder review, 06). The card is opaque to it; the world inside is lit only by its own light. It falls on the wall, through the gaps between the cards, and as a 28 px tail under each card's foot, fading to nothing, like light under a door. It does not brighten on hover or focus.
- **Strength.** 0.22 opacity at rest and 0.4 awake; 0.14 and 0.3 when stacked. Awake, its color is 70% Lamp Paper and 30% the arm's accent.

### Creature world
Each card is printed over its arm's world: the octopus's seabed for Labs, the butterfly's clearing for Studio, the spider's workbench for Robotics, from `packages/creatures`. They are a port of the founder-approved world prototypes (`experiments/creatures/worlds/`); their look and motion are not restyled, and every change made for the card is listed with its reason in `docs/design/morad-com/06-creature-worlds.md`, which also holds every value below.
- **The world fills the card.** It sits under everything in the card (`inset: 0`), opaque to the card's edges: no side fades, no top fade, no vignette, no box. Every world's ground, backdrop and props are built past the furthest the camera can see at every card size and parallax extreme, and where a world ends in depth it ends in its own atmosphere (fog, canopy shade, the lamp's falloff into the dark). Its darkest value is Shell Black, so where it is darkest it is the card.
- **Framed from the band.** The creature's camera is set in the card's 240 px band; its scale follows the band's height only (butterfly 109.1 px, spider 134.8 px, octopus 200 px per world unit), so a wider card shows more of the world at its sides, never a different creature. Above the band the same camera carries on up behind the text: trunks and canopy, the lab's wall and shelf, the deep water.
- **Darker under the text, by its own light.** The water's light falls off with height, the trunks rise into the canopy's shade, the bench lamp falls off up the wall. The caps in the Field Cap Rule hold at every camera extreme; a limiter enforces them only where the light model alone would pass them.
- **The creature and the text.** Outside a wink the creature keeps its body below the subdomain row. The creature may cover at most 15% of the name's glyph area in any frame, never the subdomain row, and no text for more than 2.0 s at a time. Its winks (see Motion grammar) are light, not body: the sun, the laser and its beam, the lantern.
- **First paint is a still.** A `<picture>` of the world in its seeded warm-up state (AVIF and WebP at 1x and 2x, 1024 by 512 CSS px, empty `alt`), anchored to the card's bottom center and cropped by the card; the band is the still's bottom 240 px. The first card's still loads eagerly at high priority (it is the largest thing on a phone's first screen); the other two are lazy and low. A card taller than 512 px shows Shell Black above the still, which is the world's own darkest value.
- **Going live.** After the scripted entrance and an idle moment, the first card in view is mounted on the next idle callback (on touch, only after the visitor first scrolls or touches the page); the others when they come within 200 px of the viewport. The shaders compile in parallel, the simulation is run to the still's state in small slices without drawing, and its first frame replaces the still in the same frame, to the pixel. Without WebGL2, or on a failed shader or lost context, the still stays.
- **States.** Still; roaming (30 fps while in view); awake (full rate, hovered or focused); paused (off screen or hidden tab); asleep (touch only, after 20 s without a gesture). See Motion grammar.
- **Readout.** A small state word drawn by the creature, shown only while it is awake (fading in over about 0.3 s), right-aligned at the card's padding from the band's right edge (24 px, 16 px below 700 px) and 14 px above its foot, in Geist Mono 500 at 10 px, at 0.62 of Warm Paper Ink. It is the prototypes' own readout, carried over; never while roaming.
- **Input.** The pointer anywhere over the card, the text included, drives the creature: the butterfly's sun and a fingertip, the spider's laser pointer, the octopus's lantern. There is no tap or click handler in the card: every click and tap navigates. On touch the roaming creature has no input.
- **Accessibility.** The world, its still and its canvases are `aria-hidden` and not focusable; the link's accessible name does not change. Nothing flashes more than three times a second (any faster blink in a prototype is slowed to 3 Hz in a card). The roaming stops with Stop motion (see Stop motion).

### Grid border
A border of small square cells around a card, in the arm's color, that wakes when the card is approached. Drawn on one canvas per card, a sibling of the link inside the list item, hidden from assistive technology and from the pointer.
- **Geometry.** Cells 5 by 5 px with a 2 px gap (7 px pitch), in two rows, forming a band 12 px deep. The ring is laid out on a whole-cell lattice centered on the card, so corners are whole two-by-two blocks and there are no half cells; the first row sits at least 2 px outside the card's edge. The canvas is snapped to whole device pixels (device pixel ratio capped at 3) so the cells stay crisp.
- **Levels.** Five levels, 0 to 4, held by 34%, 30%, 22%, 10% and 4% of the cells. Level 0 is a faint cell, not an empty one, so the border reads as one continuous frame.
- **Per-arm ramps** (opacity at levels 0 to 4). Labs: 0.07, 0.16, 0.30, 0.48, 0.72. Studio: 0.05, 0.11, 0.20, 0.33, 0.52. Robotics: 0.06, 0.11, 0.17, 0.25, 0.36, with levels 0 to 2 drawn in Robotics Amber and levels 3 and 4 in Robotics Yellow.
- **Ripple in.** From the point on the perimeter nearest to where the pointer entered, running both ways around the card. A cell starts after its share of 300 ms (by distance along the perimeter) and rises over 140 ms, with the wavefront one level brighter for a further 140 ms: every cell is lit by 440 ms and settled by 580 ms. Coming back in the middle of a leave carries on from what is on screen.
- **Shimmer.** Each cell takes a new level every 600 to 1400 ms, on its own fixed interval, from a smooth noise field that drifts along the perimeter at 40 px per second, so neighbors agree and patches travel. A cell reaches its new level in about 250 ms (time constant 85 ms).
- **Rest.** After 5 s with no pointer movement over the card, or 5 s of focus, the shimmer holds still and the loop stops. Moving the pointer resumes it, cell by cell.
- **Leave.** All cells fade out over 200 ms, quick at first and slow at the end.
- **Press pulse.** One level up across the grid, held for 120 ms and released over 160 ms.
- **Keyboard.** The grid appears at once in its settled state, with no ripple, and leaves at once.
- **Touch.** One ripple from the top-left corner when the card is first at least 60% in view, then a faint grid that holds still at levels 0 and 1. A tap runs the press pulse.
- **Reduced motion.** One fixed grid, never animated: it fades in and out over 160 ms on hover and appears at once on focus. On touch it is simply present, at levels 0 and 1.
- **Cost.** One shared animation loop for the three grids, running only while a grid is changing. A grid that is off screen is not drawn. The script loads for everyone, including reduced motion; with motion allowed it waits for the entrance to end and the page to be idle.

### Handoff curtain
A fixed layer over the page, hidden until a card is clicked or tapped: the bare wall, and on it the name's columns of light (the same stems, the same bars) in the arm's color. It opens from the card's box to the viewport. It is not played for keyboard activation, modified clicks or reduced motion.

### Skip link
"Skip to the three arms" is the first tab stop: a Lamp Paper pill with Wall Black text, 16 px from the top-left corner, off screen until it has keyboard focus. Its target, the card list, takes focus without showing a ring, because it is a place and not a control.

### Focus ring
The default is a double ring that reads on any ground: a 2 px Warm Paper Ink outline 4 px out, over a 4 px Wall Black band. It appears on `:focus-visible` only and is never animated. Nav links narrow it to a single ring 1 px out. Arm cards replace it with a 2 px outline in the arm's accent on the card's edge, plus the grid border.

### Text selection
Lamp Paper background with Wall Black text.

### Placeholder badge (development only)
A small fixed badge near the bottom-left corner that reads "Placeholder copy · N items" and lists every element marked `data-placeholder` when opened. It is a `<details>` element in Geist Mono 400 at 0.75rem, Soft Ink on Panel Black with a 1 px Hairline border and a 6 px radius. Its module is loaded only when `NODE_ENV` is development, so neither its script nor its styles reach a production page. Placeholder copy is never outlined, tagged or styled differently on the page itself.

## Do's and Don'ts

### Do:
- **Do** draw light as vertical bars: a 2 px line every 4 px at 1x, a 1.5 px line every 3.5 px on dense screens, and a 1 px line every 3 px below 480 px wide.
- **Do** keep the content column at `min(1312px, 50svh * 2.9372)` so every block ends on the name's right edge, and update 2.9372 if the wordmark outline is regenerated.
- **Do** lead a card with its arm's name, then one line, then the subdomain row, then the 240 px creature band bled to the card's edges, all printed over the arm's world.
- **Do** let the world fill the card to every edge and darken under the text by its own light, within the caps (0.20 under the name, 0.05 under the line, 0.09 under the subdomain row).
- **Do** paint each world first with its generated still, and regenerate the stills (`scripts/creature-stills.mjs`) whenever a creature, its world or a token it reads changes.
- **Do** let a creature answer the text only with light: the letter brightens to Lamp Paper and the accent glows behind it.
- **Do** run a roaming creature at 30 fps, at full rate only while its card is hovered or focused, and pause it off screen and in a hidden tab; on touch, mount nothing before the first gesture and sleep after 20 s without one.
- **Do** keep the hero's light behind the cards: on the wall, between them, and 28 px under each foot, masked by the letter stems that actually cross it.
- **Do** keep every part of a creature inside its card: the frame follows it (a soft dead-zone pan, never faster than it, 0 px past the edge), and it does not roam where the frame cannot show it.
- **Do** keep about 17 px of clear wall around every card for its grid border.
- **Do** give each arm its own opacity ramp in the grid border, and draw the faint Robotics levels in `--robotics-dim`.
- **Do** start every entrance from a visible, readable state. Only the subline may start from 0 opacity.
- **Do** read hover from an element that does not move, and keep hover styles inside `@media (hover: hover) and (pointer: fine)`.
- **Do** show the focused state at once: outline, light and grid with no transition, and no curtain on keyboard activation.
- **Do** give every motion a reduced-motion form that is a finished still: no translation or scale, color and opacity changes at 160 ms, one fixed grid.
- **Do** build the first paint from HTML and CSS only, and let WebGL take over from it in one frame on desktop pointers.
- **Do** stop every loop when nothing is changing: draw on demand, rest the grid after 5 s, and draw nothing off screen. The roaming creatures are the one loop allowed on a resting page, and only while in view.
- **Do** keep every target at least 44 px tall, extending the hit area invisibly when the control is smaller.
- **Do** mark anything that is not real with `data-placeholder` and a short label, and track it with the development-only badge.
- **Do** use the three curves and seven durations in `tokens.css`; exits use 200 ms.

### Don't:
- **Don't** set text on an accent ground or use an accent as a text color.
- **Don't** color anything at rest beyond the three 6 px dots and the worlds' own palettes (and, on touch, the faint held grid).
- **Don't** tint the light in the name or on the wall. It is paper-white at every moment.
- **Don't** wake more than one arm at a time, and don't dim the other two cards.
- **Don't** put a frame, bezel, drawn stand-in, tag or other image in a card, don't box, fade or vignette the world, and don't draw or substitute a world still by hand.
- **Don't** restyle or retime the creatures, show a creature's readout while it roams, or let more than one creature be awake.
- **Don't** let the world draw in front of the text, let a creature cover the subdomain row or more than 15% of the name, or give a letter the accent color.
- **Don't** lift, tilt, fill or scale a card, or swap its text, on hover, focus or press.
- **Don't** put a small labeled row above a card's name.
- **Don't** box the light: no rectangle of striations, and no bars that stop on a card's edge.
- **Don't** add a second pointer response to the name: no shimmer, lamp, lean or color.
- **Don't** add a fourth easing curve, and don't use `ease-in`.
- **Don't** animate anything in response to the keyboard.
- **Don't** draw light as a smooth glow, a mesh gradient or a blur; and don't add drop shadows.
- **Don't** place text over the lit letters, and don't let the falling light behind text exceed the cap.
- **Don't** load the name's WebGL scene on touch devices, with Save-Data, or with reduced motion.
- **Don't** add a library that runs a loop every frame. Apart from the roaming creatures in view, the page requests no animation frames at rest.
- **Don't** let anything move on its own for more than 5 s unless the page's Stop motion control stops it (WCAG 2.2.2).
- **Don't** draw a world's details in the language of the hero's light (bright vertical stripes rising and fading upward): the forest's trees are dark silhouettes against its mist.
- **Don't** delay or intercept a card's navigation for the sake of an animation.
- **Don't** outline or tag placeholder copy on the page.
- **Don't** add a second hairline or a second typeface per role.
- **Don't** put an invented number, date, client or claim on the page. The only number in this hero is the real time in Cairo.
