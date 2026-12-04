---
name: Mourad
description: The name "Mourad" cut through a near-black wall as striated light, two type-led doors standing in the light that falls from it, each showing its arm's work drawn in that light, and the page closing on the name again, edge to edge.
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
  about-title:
    fontFamily: "Instrument Serif, Georgia, 'Times New Roman', serif"
    fontSize: "clamp(2.75rem, 1.6rem + 4vw, 5rem)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.02em"
  page-title:
    fontFamily: "Instrument Serif, Georgia, 'Times New Roman', serif"
    fontSize: "clamp(2.5rem, 1.6rem + 3vw, 4rem)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.02em"
  card-name:
    fontFamily: "Instrument Serif, Georgia, 'Times New Roman', serif"
    fontSize: "3.5rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.02em"
  statement:
    fontFamily: "Instrument Serif, Georgia, 'Times New Roman', serif"
    fontSize: "clamp(1.75rem, 1.1rem + 2.2vw, 2.75rem)"
    fontWeight: 400
    lineHeight: 1.18
    letterSpacing: "-0.01em"
  statement-claim:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 1.1rem + 2.2vw, 2.75rem)"
    fontWeight: 600
    lineHeight: 1.18
    letterSpacing: "-0.02em"
  section-heading:
    fontFamily: "Instrument Serif, Georgia, 'Times New Roman', serif"
    fontSize: "2rem"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  note:
    fontFamily: "Instrument Serif, Georgia, 'Times New Roman', serif"
    fontSize: "clamp(1.375rem, 1.1rem + 0.8vw, 1.75rem)"
    fontWeight: 400
    lineHeight: 1.4
  option:
    fontFamily: "Instrument Serif, Georgia, 'Times New Roman', serif"
    fontSize: "2rem"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.01em"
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
  body:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  prose:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  action:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1
  cta:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1
  field-label:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4
  data:
    fontFamily: "Geist Mono, ui-monospace, 'SF Mono', Menlo, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Geist Mono, ui-monospace, 'SF Mono', Menlo, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.06em"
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
  cta-primary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.black}"
    typography: "{typography.cta}"
    rounded: "{rounded.pill}"
    padding: "0 24px"
    height: "44px"
  cta-primary-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.black}"
  cta-secondary:
    textColor: "{colors.ink}"
    typography: "{typography.cta}"
    rounded: "{rounded.pill}"
    padding: "0 24px"
    height: "44px"
  cta-secondary-hover:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.black}"
  nav-link:
    textColor: "{colors.ink}"
    typography: "{typography.nav}"
    padding: "0 4px 0 5px"
    height: "44px"
  footer-link:
    textColor: "{colors.ink}"
    typography: "{typography.nav}"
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
  works-band:
    backgroundColor: "{colors.bg-1}"
    height: "240px"
    width: "100%"
  concept-tag:
    textColor: "{colors.ink-quiet}"
    typography: "{typography.label}"
  compact-wordmark:
    width: "160px"
  footer-wordmark:
    width: "100vw"
    height: "calc(100vw / 3.5434)"
  contact-option:
    textColor: "{colors.ink-soft}"
    typography: "{typography.option}"
    height: "56px"
  contact-option-checked:
    textColor: "{colors.ink}"
  contact-field:
    backgroundColor: "{colors.bg-1}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.card}"
    padding: "12px 16px"
    height: "48px"
  skip-link:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.black}"
    typography: "{typography.action}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
    height: "44px"
  placeholder-badge:
    backgroundColor: "{colors.bg-2}"
    textColor: "{colors.ink-soft}"
    padding: "6px 10px"
---

> **Decision, 4 Dec 2026 (founder): Robotics is part of Labs.** Labs already does hardware, and the first robotics project starts in months. Mourad has two arms, Labs and Studio; `robotics.mourad.com` stays reserved. The hero has two doors, Labs and Studio; Robotics notes below describe the retired third card.


# Design System: Mourad

Recorded from mourad.com v1 as built (prompt 10, finish review of 29 Nov 2026): `apps/mourad/app/` (`_hero/`, `_sections/`, `_site/`, `_contact/`, `(pages)/`, `_og/`, `globals.css`, `layout.tsx`), `packages/ui/src/`, `packages/render/src/`, `packages/works/src/`, `packages/three/src/`. Scope: the home page (masthead, statement, the three arm cards with the works, and the sections below them), the footer, the compact masthead, /about, /contact, /privacy, /careers (built, switched off), the 404, and the share images. The specs behind it are `docs/design/mourad-com/01`–`04` and `09`–`15`; the review gates and what they found are in `review-log.md`. Where this file and the code disagree, the code is right and this file is stale.

## Overview

**Creative North Star: "The Name Is the Window"**

The page is a near-black wall. The name "Mourad" is cut through it at the scale of a newspaper masthead, as wide as the content column, and the only light on the page is what comes through its five letters: fine vertical bars of paper-white light inside the letters, and columns of the same light falling straight down from their stems onto everything below. Under the name sits one dateline row (a sentence of links, the live time in Cairo, a Contact pill) closed by a single hairline, then one headline, then three doors standing in the falling light, one per arm. Below the doors the page continues on the same wall, in the same column, on the same left edge: one statement paragraph, a diagram of how the arms connect, and a short note from the founder. It closes on the name again, edge to edge across the footer, its stems' columns rising from it: the page opens on the name and ends on it.

The system is dark only (`color-scheme: dark`, no theme toggle) and deliberately sparse: one material, one hairline per page, three families of type. The doors are made of type: an arm's name, one line on what it does, and where the link goes, on a flat Shell Black card. Each door's foot is the works band, where that arm's work is shown being done as a short scripted scene, a dark room lit only by the work, engraved in the same bars of light. The light that falls from the name passes behind the cards and shows again only as a short tail under each card's foot. Color is almost absent. At rest it is 6 px dots, one before each arm wherever an arm is named, and, inside each works band, that arm's own accent on the one or two things in its scene that carry it. An arm's color wakes around its card only while that arm is pointed at, focused or pressed, as a border of small grid cells. The light in the name is paper-white at every moment. (The creatures that once lived in the cards are archived: `archive/creatures/README.md`.)

The page is finished at first paint. The server-rendered HTML and CSS draw the complete lit hero (a still made of gradients and a mask) and each band's key beat (a committed image), with no script. On desktop pointers a WebGL layer later draws the name's light in the same place and adds one thing: near the pointer, the bars in the name brighten and thicken. On every device that can, the works then take over their bands and play while in view. The page's one Stop motion control halts them; otherwise, apart from the works and a pointer's own effects, nothing on the page moves.

**Key Characteristics:**
- One light source, one material: vertical bars of paper-white light, in the letters, falling from them, engraving the works, and filling the footer's name.
- A masthead, not a centered hero: name, dateline, headline, three ways in, then everything below, all on one left edge.
- Doors, not screens: the cards are type; the only picture in a card is its works band, the arm's work drawn in the page's light.
- Color has one job: arm dots at rest, each arm's accent on its own work, one arm awake at a time.
- Serif for the name, the headlines, the statement's explanation, the arm names and the founder's note; mono for facts; sans for the nav, the card lines, the claims and actions.
- Light changes; objects barely move. Nothing lifts, tilts, fills or scales except a pill under a press; sections rise 12 px once as they reveal.
- Complete without JavaScript, without WebGL, and with reduced motion. Nothing runs off screen or in a hidden tab.

### Motion grammar

Motion is brightness first. Almost nothing changes position.

- **Curves.** Exactly three, defined in `packages/ui/src/tokens.css`, and no others may be added: `--ease-out` `cubic-bezier(0.23, 1, 0.32, 1)` for anything entering or answering the visitor (section reveals, the works' entrance and settle included); `--ease-in-out` `cubic-bezier(0.77, 0, 0.175, 1)` for something on screen that changes size or travels (the handoff curtain, the diagram's light); `--ease-soft` `cubic-bezier(0.32, 0.72, 0, 1)` for the light coming up on load. The CSS keyword `ease` is used for small color and opacity changes and for the route cross-fade. Scroll-linked values are linear. Values drawn in the canvas and the shader approach their targets exponentially in code.
- **Durations.** `--dur-press` 120 ms, `--dur-fast` 160 ms, `--dur-exit` 200 ms, `--dur-base` 240 ms, `--dur-slow` 400 ms, `--dur-entrance` 700 ms, `--dur-ignite` 1100 ms. Entering a hover state uses 160 ms for small changes (underline, pill fill, arrow, field border); leaving uses 200 ms. Exits are faster than entrances.
- **Entrance from a visible state.** On load the light in the letters comes up from 0.22 of its resting opacity over 1100 ms on `--ease-soft` (the shafts from 0.03 to their resting 0.13). The two headline lines start at 0.45 opacity and rise 12 px and 10 px over 700 ms, delayed 80 ms and 160 ms. The cards start at 0.4 opacity and rise 28 px over 700 ms, delayed 380, 440 and 480 ms. Only the subline starts from 0 (600 ms, delayed 300 ms, 6 px). The nav, clock and pill do not animate. All of it is CSS keyframes with `animation-fill-mode: backwards`, so it runs from the first frame without script, and it ends at 1180 ms.
- **One pointer interaction on the name.** In the live scene, within a Gaussian radius around the pointer (sigma 150 px), the bars in the name brighten by up to 30% and the lit part of each bar thickens from 43% to 55% of the period. The position follows the pointer smoothly (`1 - exp(-6 * dt)` per frame) and the effect fades in and out with a 100 ms time constant, about 300 ms to complete, as the pointer arrives or leaves the window. Nothing else in the name moves: no shimmer, no lamp, no lean, no color.
- **The grid border.** Pointing at a card wakes a border of small cells around it (see Components): it ripples in from where the pointer entered, shimmers slowly, rests after 5 s without pointer movement, and fades out in 200 ms when the pointer leaves.
- **The works.** The first time a band is 20% in view, light falls into it at that card's letter-stem columns and the scene is revealed sideways from them (1.8 s, once, never replayed); then the scene loops while the band is in view. There is no cursor interaction in the band; the hovered card only draws at a higher frame rate. Full values under Components, "Works band".
- **Section reveals.** Below the hero, each section's content enters once, the first time 15% of it is in view: from 0.7 opacity and 12 px low to rest, over 700 ms on `--ease-out`. One IntersectionObserver for the page (`_site/Reveals.tsx`); no scroll library.
- **The diagram's light.** On the diagram's first view, a short segment of Lamp Paper travels each edge once (700 ms per edge on `--ease-in-out`; the two "explorations feed" edges at 0 ms, "revenue funds" at 500 ms, all done by 1200 ms), then the lines are as at rest.
- **Route transitions.** Between mourad.com pages the content cross-fades (old out 200 ms, new in 240 ms, `ease`) through React's `<ViewTransition>`; the compact masthead is named (`masthead`) and holds still. From the home page, whose masthead is a different element, the whole page cross-fades. The arm cards keep their handoff curtain: it is for leaving the site.
- **Hover is read from the thing that does not move.** Card hover is matched on the list item, which holds the link and its border canvas. Hover styles exist only inside `@media (hover: hover) and (pointer: fine)`.
- **Keyboard focus is never animated.** On `:focus-visible` a card's outline and its grid border appear at once, in their settled state, and leave at once. Activating a card from the keyboard navigates with no curtain.
- **Nothing runs that is not seen.** There is no smooth-scroll library and no scroll-trigger library. The WebGL name scene draws on demand and stops when the pointer stops. The grid loop runs only while a grid is changing. The works share one animation loop, requested only while some card is entering, playing or settling in view. Everything stops while its subject is off screen and in a hidden tab.
- **Scroll.** Where the page can scroll, a passive scroll handler maps two values at most once per frame, linearly: the headline block rises up to 28 px, and the live scene's light falls from 1 to 0.88 (it recedes only slightly, so the name is still the brightest thing with the cards in full view). The headline never fades. Nothing is pinned.
- **Handoff.** A click or tap on a card never delays the link. The curtain, which is the bare wall with the name's columns of light on it in that arm's color, opens from the card's own box to the full viewport (480 ms, `--ease-in-out`) while the masthead, headline and cards fade out in 200 ms. If the navigation has not committed after 1.2 s, the curtain fades out in 200 ms and the page is given back.
- **Reduced motion is a designed still.** With `prefers-reduced-motion: reduce` the hero is fully lit from the first frame; the headline, subline and cards fade together from 0.6 over 300 ms with no movement; the arrow does not nudge; the grid border is one fixed grid that fades in and out in 160 ms on hover and appears at once on focus; the clock dot does not pulse; no pill scales; the works are not loaded and each band shows its still; sections are in place; the diagram's light does not travel; route changes have no cross-fade; the page starts with motion stopped unless the visitor chose otherwise; and neither the WebGL scene nor the scroll and handoff script is loaded.

### What is provisional

Decided by the founder on 29 Nov 2026 (`PRODUCT.md`): the hero headline, "One team. Three ways to *build*.", is final; the three accents are confirmed (Labs #2f6bff, Studio #ff6a4d, Robotics #ffd21f); the works (v7) are approved.

Still open:

- **The wordmark typeface.** The name is set in Instrument Serif 400 and shipped as outlines generated by `packages/ui/scripts/make-wordmark.mjs` into `packages/ui/src/wordmark-path.ts`. It stays provisional. Changing it means changing one font path and rerunning the script; the measure constant (3.5434), the letter-stem gradient, the footer's height, the share image and the touch icon change with it.
- **Placeholder copy**, each element marked with `data-placeholder`: the hero subline; the three card lines; the statement paragraph; the founder note; the contact email (`hello@mourad.com`, in the footer, on /contact and on /privacy); the about statement; the about principles; the "where we work" line; the contact form's budget brackets; the privacy copy (pending legal review); the careers copy (how we hire, how we work, hiring steps).
- **The contact email and the booking link.** The email is the placeholder above. "Book a call" stays hidden until `NEXT_PUBLIC_CALCOM_STUDIO` holds a link (the founder plans a custom booking page).
- **The works on slow devices.** The 4× CPU throttle budget (4 ms per card per frame) is not met; under it the budget gate keeps the stills. No real mid-range phone has been measured. Meeting it would mean redrawing the scenes as WebGL geometry, a decision for the founder (`09-the-works.md`, section 11).
- **Content-gated sections.** "Latest from all three" renders only with at least three real items (today none). /careers returns a 404 and is linked nowhere until roles exist.

Placeholder copy is never outlined or tagged on the page. In development builds only, a small fixed badge counts and lists it (see Components).

### Stop motion

- **One control for the page, in the hero's voice.** "Stop motion" / "Stopping…" / "Play motion": the subline's last line, Geist Mono 13 px in Quiet Ink with a 6 px square (stop) or triangle (play) mark, a 44 px hit area and a 2 px Lamp Paper focus ring; before the cards in the tab order; a real button whose name follows its state (no `aria-pressed`); a polite status line says "Motion stopped." / "Motion playing.". A boot script applies the stored choice (`localStorage` `mourad:motion`) or reduced motion before first paint; without script it is hidden, because nothing moves. It lives on the home page only.
- **What it stops.** Every live surface joins the page's motion state (`@mourad/render/motion`): stopping lets each finish and come to rest, then everything holds; under reduced motion it is one cut. The works join it: each settles to its key beat (see Works band), and a card off screen jumps there; Play continues from the key beat. The state is mirrored on `<html data-page-motion>` before first paint (`_site/boot.ts`) and kept live by `Reveals.tsx`, so on every page, while it is not `playing`, sections are in place and the diagram's light does not travel. A stop pressed mid-travel ends it at once.
- **While stopped** nothing moves, hover and focus included; the grid border still answers.

## Colors

A near-black ground, warm paper-white ink and light, and three arm accents held almost entirely in reserve.

### Primary
- **Lamp Paper** (`paper`): the color of the light. It fills the bars in the letters, the shafts and the tail under each card through `--lamp`, a registered color property whose value is always Lamp Paper; it is the ink the works are engraved in, the bars of the footer's name, and the segment that travels the diagram's edges. Also the 10% caught edge along the top of each card, the primary CTA's fill, the fill of a ghost pill on hover and press, the skip links, the text selection and the caret.

### Secondary
The three arms are equals; none is "the" brand color.
- **Labs Blue** (`labs`), **Studio Coral** (`studio`), **Robotics Yellow** (`robotics`): each appears at rest as a 6 px dot wherever its arm is named: before its subdomain on its card, on its node in the diagram, before its option on the contact chooser (a 1 px ring, filled when chosen), and on its rows in "Latest" and /careers when those show. Inside its own works band it marks the work, on purpose only: Labs' LED, progress bar and keyword marks; Studio's code keywords, the component and the slot's flash; Robotics' stripe, lamp and the tablet's passes. While its arm is awake it colors that card's grid border, the 2 px focus outline and the 1 px press line. On the way out it colors the bars of the handoff curtain (lines at 62% of the accent over Wall Black, the bare wall between).
- **Robotics Amber** (`robotics-dim`): the three faintest levels of the Robotics grid border. Yellow turns olive at low opacity on a dark ground; amber holds its hue. It is used nowhere else.

### Neutral
- **Wall Black** (`bg-0`): the page ground on every page and the browser theme color; the apple touch icon's ground. `black` is the same value under the name used for text on Lamp Paper and for the dark band of the focus ring.
- **Shell Black** (`bg-1`): the ground of each arm card and the ground the works are engraved on; the ground of the contact form's fields; the share image's ground.
- **Panel Black** (`bg-2`): defined in the tokens. Nothing on a production page uses it; it is the ground of the development-only placeholder badge.
- **Hairline** (`rule`): the one decorative rule per page, under the dateline (home) or the compact masthead (inner pages). Not a control boundary.
- **Control Border Grey** (`border-control`): the 1 px border of the ghost pills and the secondary CTA at rest, and of the contact fields (3.8:1, the non-text minimum).
- **Scrollbar Grey** (`scrollbar`): the scrollbar thumb, on a Wall Black track.
- **Warm Paper Ink** (`ink`): headlines, nav and footer links, arm names, subdomains and arrows, the statement's claim, the founder note, field labels, error text and the border of a field in error, the border of a pill on its own page, the primary CTA's hover fill, the clock's time and dot, the "something else" dot on the chooser, and the outline of the default focus ring.
- **Soft Ink** (`ink-soft`): the mono subline, the clock's "Cairo" label, each card's line, the statement's explanation, the diagram's captions and legend, the founder's role, the principle numbers and sentences, the unchosen contact options, prose on /privacy, and every secondary line on the inner pages. 5.25:1 or better wherever it sits, including at a section's pre-reveal 0.7 opacity.
- **Quiet Ink** (`ink-quiet`): the commas between nav links, the diagram's lines, the Concept tag, and the resting underline of links inside prose.

### Named Rules
**The Arm Dots Rule.** At rest, outside the works bands, the only color on any page is 6 px dots, one before each arm wherever it is named. Inside a works band, an arm's accent marks only that arm's own work. On touch there is no hover, so after a card has first come into view its grid border stays as a faint, still frame at its two lowest levels; that is the only other color a resting page may carry.

**The Color Wakes With an Arm Rule.** An arm's color appears around its card only while that arm is under the pointer, under keyboard focus or being pressed, and only as the grid border, the focus outline and the press line. The card's own light does not change. The other two arms stay at rest and are never dimmed.

**The Paper Light Rule.** The light in the name, on the wall, under the cards and in the footer's name is Lamp Paper at every moment. It never takes an arm's color, in the still or in the live scene. There are no gels and no tint.

**The No Text on Accent Rule.** No text is set on an accent ground, and no accent is used as a text color. Text is Warm Paper Ink, Soft Ink or Quiet Ink on Wall Black or Shell Black in every state, or Wall Black on Lamp Paper (and on Warm Paper Ink, for the primary CTA's hover).

**The Equal Brightness Rule.** The three accents are matched by brightness, not by opacity. The grid border gives each arm its own opacity ramp: blue, the darkest, runs highest; yellow, the lightest, runs lowest and hands its faint levels to Robotics Amber.

**The Field Cap Rule.** Light that falls behind text is limited so the text stays readable. In the shader the falling light is clamped to 0.17 of Lamp Paper over Wall Black; in the still the shafts are a layer at 0.13 opacity (0.2 below 1024 px); the footer's rising columns are 0.13 at the letters, fading to nothing at the footer's top. No hero light is drawn over a card's text. No text is ever placed over the lit letters of the name.

## Typography

**Display Font:** Instrument Serif 400, roman and italic (with Georgia, Times New Roman, serif)
**Body Font:** Geist Sans (with system-ui, sans-serif)
**Label/Mono Font:** Geist Mono (with ui-monospace, SF Mono, Menlo, monospace)

**Character:** An editorial serif speaks wherever the page says something in its own voice: the name, the headlines, the statement's explanation, the names on the doors and in the diagram, the founder's note. A grotesk carries the things a visitor reads next or clicks, and the short claims that open the statement and the principles; a mono carries facts. All three are self-hosted: Geist from the `geist` package, Instrument Serif through `next/font/local` with `display: swap` and a metric-adjusted Times New Roman fallback (the share image reads the same release's WOFF from disk). No other family is loaded. Geist is used at 400, 500 and 600 only.

### Hierarchy
- **Wordmark** (Instrument Serif 400 roman, outlines): not live text. One path, aspect 3.5434 to 1. In the hero it is as wide as the measure and capped at 50svh tall (about 1312 by 370 px in a 1440 by 900 px window; capped at 36svh on short landscape screens). The compact masthead sets it 160 px wide (120 px below 700 px), the 404 320 px (200 px), the footer the full viewport width. It is used as a mask over the bars of light, so it renders before any font loads.
- **Headline** (Instrument Serif 400, `clamp(3.75rem, 6.7cqw, 5.5rem)`, sized from the measure so it stays on one line when the measure narrows, line-height 1, tracking -0.02em, `text-wrap: balance`): the home page's `h1`. Below 1024 px it is `clamp(2.5rem, 11.2vw, 4.5rem)` and each sentence takes its own line; on short landscape screens it is `clamp(2rem, 5vw, 2.75rem)` on one line.
- **About title** (Instrument Serif 400, `clamp(2.75rem, 1.6rem + 4vw, 5rem)`, line-height 1.02, tracking -0.02em, at most 16em, balanced): the /about `h1`.
- **Page title** (Instrument Serif 400, `clamp(2.5rem, 1.6rem + 3vw, 4rem)`, line-height 1.02, tracking -0.02em, balanced): the `h1` of /contact, /privacy and /careers. The 404's one line is Instrument Serif 2.5rem/1.1 (2rem below 700 px).
- **Card name** (Instrument Serif 400, 3.5rem, line-height 1, tracking -0.02em): the arm's name, the first thing in its card. 2.75rem below 1280 px, 2.5rem below 1024 px, 2.25rem below 700 px. The visible name is hidden from assistive technology and the whole name is kept as screen-reader text, so the link's accessible name reads "Enter Labs, …". The diagram's node names use the same face at 2.5rem (2rem below 700 px); "Cairo" on /about is 2.5rem.
- **Statement** (one size for two voices, `clamp(1.75rem, 1.1rem + 2.2vw, 2.75rem)`, line-height 1.18, at most 22em, `text-wrap: pretty`): a Geist 600 claim in Warm Paper Ink (tracking -0.02em) running straight into an Instrument Serif 400 explanation in Soft Ink (tracking -0.01em).
- **Section heading** (Instrument Serif 400, 2rem, line-height 1.1, tracking -0.01em, balanced; 1.75rem below 700 px): the visible `h2`s ("How the arms connect", "What we believe", "Where we work"). Sections whose design has no visible heading carry a visually hidden one. /privacy and /careers set their `h2`s and row titles at 1.75rem/1.15.
- **Note** (Instrument Serif 400, `clamp(1.375rem, 1.1rem + 0.8vw, 1.75rem)`, line-height 1.4, Warm Paper Ink, at most 34em): the founder's note. The contact confirmation is the same voice at `clamp(1.5rem, 1.2rem + 1vw, 2rem)`/1.3.
- **Option** (Instrument Serif 400, 2rem, line-height 1.1, tracking -0.01em; 1.5rem below 700 px): the contact chooser's four options.
- **Card line** (Geist Sans 400, 0.9375rem, line-height 1.45, at most 34ch, balanced, Soft Ink): the one line on what the arm does. 0.875rem below 700 px.
- **Nav and body** (Geist Sans 400, 1rem, line-height 1.5): the sentence nav, the footer's links and email, the inline arm links, the direct-contact line, the about's "where we work" line and the contact inputs. /privacy's prose is 1.0625rem/1.6, at most 38em. The about principles' claims are Geist 600 1.25rem/1.3, their sentences Instrument Serif 1.25rem/1.35.
- **Action** (Geist Sans 500, 0.875rem): the compact ghost pills (line-height 1), the skip links (line-height 1.5) and the ↗ on each card (line-height 1.25rem). Field labels are Geist 500 0.875rem/1.4; "(required)" in them is 400 in Soft Ink.
- **CTA** (Geist Sans 500, 0.9375rem, line-height 1): the primary and secondary pills.
- **Data** (Geist Mono 400, 0.8125rem): the clock (line-height 1.5, tabular figures), the subline (line-height 1.6, at most 30ch, balanced), each card's subdomain (line-height 1.25rem, Warm Paper Ink), "Cairo" in the footer, the diagram's captions (line-height 1.35, at most 10ch) and phone legend, the founder's signature, the principle numbers, and dates and role details where they show.
- **Label** (Geist Mono 400, 0.75rem, line-height 1, tracking 0.06em, uppercase): the Concept tag only.

### Named Rules
**The One Italic Rule.** Italic is used on exactly one word of a page's headline: "build" on the home page, "open" on /about. A period after it stays roman. The italic is the emphasis, so the word gets no other treatment.

**The Shared Baseline Rule.** When the subline sits beside the headline, its last line shares the headline's baseline. The lift is computed from the two fonts' metrics (`max(0px, headline size * 0.168 - 0.523em)`), not nudged by eye, so it holds at every headline size.

**The Mono Is for Facts Rule.** Mono carries facts and annotations: the clock, the subline, the subdomains, the place, the diagram's relations, the signature, ordinal numbers and dates, in sentence case or lower case as written. Mono is never used for the nav, an arm's name or a call to action. The one exception, by the founder's brief, is the Concept tag on the Robotics band: an uppercase, tracked mono label, because a concept must always be labelled where it is shown (`PRODUCT.md`). There is no other uppercase tracked label.

**The Name Leads Rule.** A card begins with its arm's name. No small labeled row sits above it; the subdomain row is the last line of text, so the card reads in its natural order: what it is, what it does, where it goes, then the work.

## Layout

**The Measure Follows the Name Rule.** The content column is `min(1312px, 50svh * 3.5434)` wide plus two gutters, where 3.5434 is the wordmark's aspect ratio, on every page (the hero and `_site/site.module.css`). On a short screen the name is capped at half the viewport height, and the whole column narrows with it, so every block ends on the name's right edge. The column is never wider than 1312 px and is centered. The one exception is a short landscape screen (landscape, at most 500 px tall), where the name is capped at 36svh and the column keeps its width. Only the footer's name breaks out of it, to the viewport's edges.

**The Border Lives in the Gap Rule.** A card's grid border is drawn outside the card, so the space around every card is kept clear for it: about 17 px on each side. Column gaps are 48 px and 40 px, stacked rows are 40 px and 48 px apart, and the phone gutter is 24 px so a border clears the screen edge.

**The One Left Edge Rule.** Everything below the hero and on the inner pages starts on the measure's left edge, with open wall to its right. The founder note is the one indent: one twelfth of the column in at 1024 px and wider, a letter set into the page.

Spacing uses a 4-unit scale: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 px (`--space-4` to `--space-128`).

Home page, top to bottom:

- The top block (name, dateline, headline) is at least `100svh - peek` tall, so the cards show a fixed amount above the fold. `svh` is used so mobile browser chrome never crops them.
- The wordmark starts 24 px from the top. The dateline sits 8 px under it with 8 px beneath, then the hairline.
- The headline block is pushed to the bottom of the top block (`margin-top: auto`, at least 48 px above it), so on tall screens the open space between the dateline and the headline is where the falling light is seen. 32 px separates it from the cards.
- The cards are three equal columns that share four row tracks through CSS subgrid (name, line, subdomain, works band), so names, lines and subdomain rows align across the three cards whatever the length of their copy. The works band is 8 px under the subdomain row, bled to the card's left, right and bottom edges, and 240 px tall at every width. The hero ends 64 px below the cards (48 px below 700 px).
- Then the sections, in order: the statement, how the arms connect, Latest (hidden), the founder note. Each is a `section` with `aria-labelledby`, separated by the section gap (padding above each).
- The footer: 128 px above it (96 px below 700 px), 64 px of padding inside its top (48 px), then its rows, then the name edge to edge, flush with the page's foot.

Inner pages: two skip links, the column holding the compact masthead and `main`, then the footer. Each page opens 96 px under the masthead (64 px below 700 px). /contact is a 12-column split at 1024 px and wider: the chooser in 5 columns, the form in 6, one column between; one column below. /about's principles are two per row at 1024 px and wider (48 px gap, at most 64rem), one below. The 404 at an unknown path has no masthead: its name sits 64 px from the top as the page's head.

Everything is left-aligned to one edge except the right-hand group of the dateline and the subline, which are set against the right edge of the measure in line with each other, and the footer's arm switcher, which sits at the right of its row above 700 px. Nothing breaks the grid.

### Responsive behavior

| Condition | What changes |
| --- | --- |
| 1280 px and up | Gutter 64 px. Peek 184 px. Cards three across, 48 px gap, 24 px padding, name 3.5rem. Headline on one line with the subline at its right. Section gap 128 px. |
| Below 1280 px | Gutter 40 px. Peek 196 px. Card gap 40 px. Card name 2.75rem. Section gap 128 px. |
| Below 1024 px | Gutter 32 px. Peek 328 px. Section gap 96 px. Headline switches to its smaller clamp and breaks into its two sentences; the subline moves under it, left-aligned, 16 px below; headline block padding 32 px. The cards stack, one per row at full width, 40 px apart: three columns would be too narrow to hold a subdomain on one line. Card name 2.5rem. Each card now spans the whole name, so its tail and its works entrance show all of the name's columns, and the tail is quieter (0.14). The shafts are brighter (0.2) because the gap under the name is taller. The founder note loses its indent; /about's principles and /contact's columns become one column. |
| Below 700 px | Gutter 24 px. Peek 316 px. Section gap 64 px. Top padding 16 px. The dateline becomes two rows: the sentence nav, then the clock at the left and the Contact pill at the right in a row at least 44 px tall that wraps at large text sizes. Headline block padding 24 px, and 24 px between it and the cards. Cards 48 px apart, 16 px padding, name 2.25rem, line 0.875rem. The compact masthead puts the name, clock and pill on the first row and the nav alone across the second. The diagram's captions hide and its relations show under it as a mono legend. Footer rows stack. |
| Below 480 px | The bars become a 1 px line every 3 px at every pixel density, so the small name's thin strokes hold at least three bars and the period is a whole number of device pixels at 2x and 3x. The works' stills switch to their 3 px-period files. |
| Landscape and under 500 px tall | The name is capped at 36svh and the column keeps its full width. The dateline and the headline block keep their one-row desktop form, and the headline uses its smallest clamp with the two baselines aligned by the browser (`align-items: last baseline`). |
| 2 device pixels per CSS pixel and up | The bars change from a 2 px line every 4 px to a 1.5 px line every 3.5 px (above 480 px wide). |
| No hovering fine pointer (touch) | No WebGL scene in the name and no hover styles. The works still play. Each card's grid border ripples once when the card is first 60% in view, then holds as a faint, still frame. |

DOM order equals visual order at every width. Home: two skip links, wordmark, nav links, clock, Contact, headline, subline, Stop motion, cards (Labs, Studio, Robotics), the sections, the footer. Inner pages: two skip links, compact masthead, `main`, footer.

## Elevation & Depth

There are no drop shadows. Depth comes from light: the wall is dark, the letters are openings in it, and things below are lit from above.

### The bars of light

One material, used for the letters, the shafts, the tail under each card, the works, the handoff curtain and the footer's name. The bars' line and period are page tokens on `:root` (`--bar-line`, `--bar-period`, in `apps/mourad/app/globals.css`), so the hero, the footer, the compact masthead, the 404 and the works renderer all read the same values.

- **Geometry.** Vertical bars. One bright line per period: a 2 px line every 4 px at 1x, a 1.5 px line every 3.5 px on dense screens, and a 1 px line every 3 px on any screen narrower than 480 px. In the shaders the period is snapped to a whole number of device pixels, never fewer than 2, because a fractional period beats into moiré.
- **Level between bars.** In the letters, the shafts and the footer's name and columns, half the brightness of the line (50% of the lamp color), never black. In a card's tail the gaps are clear, so the wall shows between the lines. On the curtain the lines are 62% of the arm's accent over the wall and the gaps are the bare wall; the bars are masked to the name's stems, so it is columns of colored light, never a field of color.
- **In the letters.** The bars are masked by the wordmark outline, with a slight darkening at the top of the letters (18% Wall Black fading out by 88% of the height) so the name is brightest toward its foot. The compact masthead and the 404 keep that darkening; the footer's name does not (its bars run full height).
- **Falling from the letters.** The shafts are the same bars, masked to columns that sit exactly under the letters' stems (a gradient generated from the outline, each column feathered by 0.55% of the wordmark's width) and fading down the page over 62svh. Resting opacity 0.13, or 0.2 below 1024 px. In the footer the same columns rise from the name to the footer's top edge, 0.13 at the letters fading to nothing. The compact masthead has no shafts: the falling light lives on the home page.
- **Under each card.** See "The card's light" under Components: it never covers a card's text.
- **In the works.** Each scene is engraved: drawn as tone, coverage and accent share, then turned into lines of Lamp Paper on Shell Black at the page's period by `@mourad/render`'s lines pass (ground variant, weight mode, maximum line width 0.25 of the period, a faint bloom of 0.18 from mip level 3), with a crisp overlay of hairlines, dashed outlines and 0/1 glyphs on top. The line phase is measured from the band's centre on a whole CSS pixel, so the still and the live canvas put every line in the same place.
- **Live only.** The WebGL name scene draws the same picture and adds what a still cannot: each bar has its own fixed brightness (85 to 100%), the inner edges of the letters are lit from one fixed direction, up and to the right, and shaded on the opposite side (a 2 px effect), a static film grain is added, the falling light always reaches at least as far as the cards, and the bars answer the pointer (see Motion grammar). The falling light is clamped (see the Field Cap Rule). Nothing in the name scene moves on its own.

### Still and live

- **The still** is the server-rendered page: CSS gradients and inline SVG masks for every wordmark and its light (no image file), and for each works band a `<picture>` of its key beat. It is the first paint and it is complete.
- **Touch devices get the name's still and no WebGL there, by design.** The name scene is requested only when the device has a hovering fine pointer, has not asked to save data, reports more than 2 GB of memory where it reports any, and can create a WebGL context. On a dense phone screen the vector name is sharper than a texture. The works, the grid borders and the scroll and handoff script load on every device (the works not under reduced motion).
- **The swap is one frame, not a crossfade.** Nothing live is requested before 1200 ms, after the scripted entrance has ended, and then it waits for idle. When the name scene's first frames are drawn the still's letters are hidden in the same frame; two half-faded layers of light are visibly darker or brighter than one. The shafts of the still fade out over 400 ms. The canvas fades only on the way out. The tail under the cards is always the CSS layer. In a works band, a boot script before first paint sets `data-works="build"` on the card list when the works can play (script, WebGL2, no reduced motion, no stored Stop), which hides the stills so the light can fall into the bare band; once a card's canvas has a frame it covers the band. If the works have not mounted 10 s later, the stills return.
- **Failing safe.** If the name scene's WebGL context is lost, or its median frame over the first two seconds is slower than 40 ms even after dropping to a device pixel ratio of 1, the canvas fades out and the still remains. A works band with no WebGL2, a failed program or a lost context keeps (or gets back) its still, marked `data-works-failed`; so does one whose median main-thread time per frame stays over 4 ms for 2 s (the budget gate). There is no error state and the visitor is not told.

### Shadow Vocabulary
- **Caught edge** (`box-shadow: inset 0 1px 0 color-mix(in srgb, var(--paper) 10%, transparent)`): the top edge of each card catches the falling light. The only decorative shadow in the system.
- **Press line** (`box-shadow: inset 0 0 0 1px var(--accent)`, added to the caught edge): a 1 px line in the arm's color just inside a card while it is pressed.
- **Focus band** (`box-shadow: 0 0 0 4px var(--black)`): the dark inner band of the default focus ring, also drawn around a focused contact option. See Components.
- **Option ring** (`box-shadow: inset 0 0 0 1px var(--dot)`): the unchosen contact option's dot, drawn as a 1 px ring in its arm's color.

### Named Rules
**The Light Is the Depth Rule.** Surfaces are flat. Nothing floats on a drop shadow or a blur. A card is separated from the wall by one step of tone (Wall Black to Shell Black), by its caught edge, and by the light that passes around it.

**The Striations Never Smooth Rule.** Light is always drawn as bars. There is no smooth glow, mesh gradient or soft fill anywhere in the system; even the handoff curtain is bars. The one bloom is the works engraver's faint 0.18 around its own lines, which follows the lines and never fills space.

**The Light Passes Through Rule.** Light is never boxed, and it never covers a card's text. The columns that fall from the name pass behind the cards and show again only as a 28 px tail under each card's foot, like light under a door. The one place they continue into a card is its works band, during the entrance only: at that card's own stem columns, below its text, gone by 1.8 s.

## Shapes

- **Square corners.** The arm cards have no radius, no border and no bezel (radius 0). A card is a flat rectangle of Shell Black. The contact fields are square too (radius 0), like the cards.
- **Small square cells.** The grid border is built from 5 px squares with no radius, 2 px apart.
- **Pills** (999 px) for controls that are not cards: Contact and Get in touch, the primary and secondary CTAs, and the skip links.
- **Circles** only as 6 px dots: before each arm wherever it is named, in its accent; before the clock and the chooser's "something else" in Warm Paper Ink.
- **One hairline per page** (1 px, Hairline) closes the dateline or the compact masthead. There are no other rules, dividers, boxes or card borders; rows and sections are separated by space.
- **Lines at 45°.** The diagram is a triangle whose every edge runs at 45° (a 720 by 300 box scaled uniformly), 1 px non-scaling strokes with square caps, each arrowhead two 6-unit strokes, one horizontal and one vertical.
- **Arrows are typed characters.** ↗ for links that leave mourad.com (the arm sites, Start a project, Book a call), → for links within it.
- **The select's chevron** is two small gradient triangles in Soft Ink, not an icon.
- **Development only:** the placeholder badge has a 6 px radius and a 1 px Hairline border.

## Components

**The Doors Show Only the Work Rule.** A card contains its arm's name, one line on what it does, where the link goes, and its works band: the arm's work, drawn in the page's light and plainly an illustration. There is no device frame, no bezel, no drawn stand-in, no photograph and no placeholder picture. The Robotics work is labelled Concept.

### Wordmark link
The name is the home link (accessible name "Mourad, home"), the first tab stop after the skip links; on the home page it is marked `aria-current="page"`. It is a block exactly the size of the outline, filled with the bars of light. It has no hover state of its own; in the hero's live scene its bars answer the pointer. Focus shows the default double ring. In Windows high contrast mode the masked fill is replaced by solid `CanvasText` (every wordmark, the footer's included) so the name does not vanish.

### Dateline
One row directly under the name: the sentence nav at the left; the clock and the Contact pill at the right, 24 px apart; one hairline beneath.

### Sentence nav
- **Style:** "Labs, Studio, Robotics, About" set as a sentence in Nav type. The commas are Quiet Ink, tucked against their word, and hidden from assistive technology. The arms are full links to their subdomains; About navigates client-side.
- **Hit area:** each link is at least 44 px tall, with 5 px and 4 px of side padding.
- **Hover and press:** a 1 px underline, 0.32em below the baseline, fades in over 160 ms and out over 200 ms. On its own page a link is marked `aria-current="page"` and keeps its underline.
- **Focus:** a single 2 px Warm Paper Ink ring 1 px outside the link, with no dark band, so it never covers the neighboring link. While a link shows its ring, its comma is hidden; nothing shifts.

### Compact masthead
Every page but the home page and the root 404. A grid row: the wordmark (160 px wide, 120 px below 700 px) in its bars of light as the home link, the sentence nav, then the clock and the Contact pill 24 px apart (16 px below 700 px); 24 px above, 8 px below, one hairline under it. It is the `header` (banner) and is named for view transitions, so it holds still while the page under it cross-fades. No WebGL and no shafts.

### Cairo clock
A 6 px Warm Paper Ink dot, "Cairo" in Soft Ink, and the time in Warm Paper Ink, in Data type with tabular figures and a reserved width of 5ch. The time is the real local time in the `Africa/Cairo` zone, 24-hour, in a `<time>` element, written by an inline script before first paint and updated on the minute. The dot dips to 0.35 opacity once over 600 ms when the minute changes, never on the first reading. Without JavaScript the time is hidden and the place remains. The label reads "Local time in Cairo" to assistive technology. One component in three places: the hero, the compact masthead and /about.

### Ghost pill (Contact, Get in touch)
The compact secondary pill, `Pill` in `packages/ui`, used in the dateline, the compact masthead and the footer.
- **Shape:** at least 36 px tall (it grows with the text size) with 16 px side padding and a 1 px Control Border Grey border; an invisible extension gives it a 44 px tall hit area. It renders as a client-side link when given one (`as`).
- **Hover and press:** fills Lamp Paper with Wall Black text and a matching border, 160 ms in and 200 ms out. On press it scales to 0.97 over 120 ms (no scale with reduced motion).
- **Current page:** marked `aria-current="page"`, its border turns Warm Paper Ink and it does not fill. The footer's Get in touch steps out entirely on /contact, where it would point at itself.
- **Focus:** the default double ring.

### CTA pills (primary and secondary)
The page-body calls to action (`_site/cta.module.css`), in a row 32 px under what they follow, 16 px apart. Labels are a verb and an object: "Start a project ↗", "Send message", "Back to home", "Get in touch", "Book a call ↗", "See open roles", "Introduce yourself".
- **Shape:** at least 44 px tall, 24 px side padding, 1 px border, CTA type, the arrow 0.35em after the label.
- **Primary:** Lamp Paper fill and border, Wall Black text. Hover (fine pointers) shifts the fill and border to Warm Paper Ink. While sending it is `aria-disabled` with a progress cursor.
- **Secondary:** transparent with a Control Border Grey border and Warm Paper Ink text; hover fills Lamp Paper with Wall Black text.
- **Press:** both scale to 0.97 over 120 ms (none with reduced motion). Colors change in 160 ms and return in 200 ms.
- **Focus:** the default double ring.

### Hero statement
The headline at the left and the subline at the right, bottom-aligned on a shared baseline, at least 48 px apart. The subline is Soft Ink, at most 30ch, right-aligned when beside the headline and left-aligned when stacked under it; Stop motion is its last line.

### Arm card
One link per arm; the whole card is the target. A flat, square-cornered rectangle of Shell Black with 24 px padding (16 px below 700 px) and the caught edge along its top. Accessible name, read from its content with visually hidden words: "Enter Labs, [its line], labs.mourad.com"; Robotics reads "Enter Robotics, construction robotics for interior finishing (concept), robotics.mourad.com".
- **Layers.** The card is its own stacking context: the card's caught top edge and press line (`::after`), then the text, then the works band at its foot. The hero's light is not drawn over the card; its tail falls below the card's foot.
- **Name row.** The arm's name in Card name type, Warm Paper Ink (see Typography). It is the first thing in the card.
- **Line row.** One line on what the arm does in Card line type, Soft Ink, 12 px under the name (8 px below 700 px). Placeholder copy.
- **Subdomain row.** 16 px under the line (12 px below 700 px): a 6 px dot in the arm's accent, 8 px, the subdomain in Data type, 8 px, then ↗ in Action type. If the subdomain must wrap at large text sizes it breaks before a dot, and the accent dot and the arrow stay on its first line.
- **Works band.** The card's foot, 8 px under the subdomain row, 240 px tall (see Works band below).
- **Hover (fine pointers only).** The grid border wakes; it is the hover frame. The ↗ moves 2 px up and right, 160 ms in and 200 ms out. The hovered card's works draw at 60 fps. Nothing lifts, fills, tilts or swaps, and neither the card's tail nor the name's light changes.
- **Focus.** The same grid, at once, plus a 2 px solid outline in the arm's accent on the card's own edge (offset 0), in place of the default double ring. The outline is CSS, so focus is unmistakable before the grid script has loaded.
- **Press.** In CSS, with no script: the press line appears. With script, the grid pulses. The card does not scale.
- **High contrast.** In forced-colors mode each card gets a 1 px `CanvasText` border and its works band hides; the text stays.

### The card's light
A layer behind each card (`.card::before`), not a box of its own.
- **Material.** The bars of light: Lamp Paper lines with clear gaps, at the page's bar line and period.
- **Where it falls.** Masked by the same letter-stem gradient the shafts use, stretched across the whole card row and shifted to the card's place in it, so each card shows the columns that actually cross it and the three cards differ. When the cards are stacked, each spans the whole name and shows all of its columns. It falls on the wall, through the gaps between the cards, and as a 28 px tail under each card's foot, fading to nothing, like light under a door. Never over a card's content (founder review, prompt 05).
- **Strength.** 0.22 opacity (0.14 when stacked), at every moment: it does not brighten or take color on hover, focus or press. The grid border is the hover frame.

### Works band
Each card's foot shows that arm's work being done as a short scripted scene: a dark room lit only by the work, one person in it, upper body only, drawn by that light. Built in `packages/works` (`@mourad/works`: renderer, scenes, runner, camera, figure), mounted by `apps/mourad/app/_hero/WorksMount.tsx`; every value is in `docs/design/mourad-com/09-the-works.md` (v7, founder-approved).
- **Scenes.** Labs, "Night shift" (11 s loop, key beat 4.6 s): wiring a development board beside a laptop. Studio, "The conductor" (10 s, 12 s of choreography through a time warp; key beat 4.9 s): drawing code out of the air into a component and sending it into a page. Robotics, "Inspection light" (11 s, key beat 4.4 s): directing a finishing robot along an interior wall with a tablet. Each scene is a pure function of loop time, so its loop is seamless and it can jump to its key beat.
- **Frame.** Bled to the card's left, right and bottom edges, 240 px tall at every width, nothing drawn above its top edge. Fit height, crop width: scene space is 240 units tall with its centre at the band's centre, so a wider card shows more of each side, never a bigger scene. Two canvases per card (the WebGL2 engraving and a 2D crisp overlay), device pixel ratio capped at 2.
- **Still.** A server-rendered `<picture>` of the key beat, rendered by the real scenes (`scripts/works/stills.mjs`), committed to `apps/mourad/public/works/`: 960 by 240 (the widest band, stacked at 1023 px), AVIF and WebP, at 1x (4 px period), 2x (3.5 px period) and 2x below 480 px (3 px period), centre-cropped by `object-fit: cover`. The first card's still loads eagerly, the others lazily; width and height are set, so layout shift is 0. It is the first paint when the works cannot play, the reduced-motion frame, the no-WebGL frame and the fallback after a failure.
- **Entrance.** The first time a band is 20% in view, light falls only at that card's letter-stem columns (placed by the wordmark's live box, as the tail is): the columns drop from the band's top over 0.6 s on `--ease-out` (a trail at tone 0.28, the head brightest at 0.78 over its last 36 units); the scene's opening frame is revealed sideways from them, 0.4–1.4 s, on `--ease-out`; the columns fade out 1.2–1.8 s; the loop runs from 1.8 s. It never replays. Stopped at load or mid-entrance, the key beat is drawn at once.
- **Running.** Plays while its band is at least 20% in view; pauses off screen and in a hidden tab and resumes where it was. 30 fps unhovered, 60 fps for the hovered card, time at the real rate. Phases are offset (Labs 0, Studio 3.3 s, Robotics 6.6 s) so no two key beats land together. Nothing answers the cursor.
- **Stop.** Settles each card by the shortest way round its loop to its key beat over 0.8 s on `--ease-out`, then draws nothing; a card not in view jumps there. If reduced motion is turned on while the works run, each card draws its key beat.
- **Loading.** Its own chunk (19.5 KB gzipped), mounted after the entrance (1200 ms) and idle, on every device, touch included, unless reduced motion is on.
- **Measured** (29 Nov 2026, Intel Arc 140T through ANGLE): main thread per card per frame without throttle, p50 Labs 1.0–1.5 ms, Studio 0.2 ms, Robotics 1.2–1.4 ms; 0 draws in 2 s off screen and in a hidden tab; 29.3 and 59 fps. Under 4× CPU throttle at 390 px the 4 ms budget is **not met** (p50 Labs 6–14 ms, Studio 4.1–4.7 ms, Robotics 6–15 ms), and the budget gate puts all three cards back on their stills, as designed.
- **Accessibility.** The band, its canvases, its still and the tag are `aria-hidden`, take no pointer events and have no tab stop; the card stays one link.

### Concept tag
"CONCEPT", real text in the top-left of the Robotics band, 12 px in from each edge, in Label type (Geist Mono 0.75rem, uppercase, tracking 0.06em) in Quiet Ink (5.7:1 on Shell Black; that corner of the scene is the dark far end of the wall). It sits over the still and the live canvas alike. It is visual only (`aria-hidden`); the card's accessible name says "(concept)". It is the one uppercase tracked label in the system (see The Mono Is for Facts Rule).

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

### Statement section
One paragraph in Statement type at the measure's left edge, at most 22em: the claim "Mourad is one senior team in Cairo, with three arms." in Geist 600 Warm Paper Ink running into the explanation in Instrument Serif Soft Ink. Its heading, "What Mourad is", is visually hidden. Placeholder copy.

### Arms diagram
"How the arms connect" (on /about, "The three arms, and how work moves between them"), a visible Section heading, then a figure at most 880 px wide, 48 px under it.
- **Nodes.** Labs at the top centre, Studio bottom left, Robotics bottom right: a 6 px dot in the arm's accent (always, at rest) and the name in Instrument Serif 2.5rem, Labs' above its dot and the others' below. Labels and captions are HTML placed over the SVG by percentage, so text keeps its size while the lines scale.
- **Edges.** Labs → Studio and Labs → Robotics, "explorations feed"; Studio → Labs, "revenue funds". The Labs–Studio pair runs either side of the line between their dots, 18 units off it, so both meet their nodes and read as two directions. Lines 1 px Quiet Ink; captions in Data type, Soft Ink, at most 10ch.
- **Light.** The one-shot travel described in Motion grammar: a 1.5 px Lamp Paper segment (14% of the edge's length) that fades out at the end of its run. None under reduced motion or while motion is stopped.
- **Phone.** Below 700 px the triangle stays at full width (node names 2rem); the captions hide and the relations list shows under the figure as a legend in Data type, Soft Ink.
- **Accessibility.** The figure is `aria-hidden`; the relations are a real list ("Labs explorations feed Studio." and so on), screen-reader text at wider widths. Forced colors draw the lines and dots in `CanvasText`.

### Latest from all three (hidden)
Built and switched off: it renders only when `@mourad/content` holds at least three real dated items, and today it holds none, so the build logs why and nothing shows. When it shows: a visible Section heading, then rows 48 px apart, separated by space, each one link: the date (Data type, Soft Ink), the title (Instrument Serif 1.75rem/1.15, underlined on hover), the summary (Geist 1rem, Soft Ink) and the arm's dot with its host and ↗.

### Founder note
A letter, not a testimonial: no portrait, no quote marks, no box. The note in Note type, Warm Paper Ink, at most 34em, indented one twelfth of the column at 1024 px and wider; 24 px under it the signature in Geist Mono 0.8125rem/1.6: "Mohamed Mourad" in Warm Paper Ink, "Founder, Cairo" in Soft Ink. Its heading is visually hidden. One component, used on the home page and /about. Placeholder copy.

### Section reveal
Any element marked `data-reveal-item`. Before it is revealed: 0.7 opacity and 12 px low; then 700 ms on `--ease-out`, once. It starts from 0.7, not lower, so Soft Ink still reads at 5.25:1 before the reveal and no text ever drops below AA. It applies only while `<html>` carries `data-reveal` (set before first paint by the boot script, removed if the observer has not started within 4 s) and `data-page-motion="playing"`; with reduced motion, no script or Stop, everything is in place.

### Footer
Every page. A `footer` (contentinfo) outside `main`, with a visually hidden `h2` "Mourad".
- **Contact row** (`#footer-contact`, the second skip link's target): the Get in touch ghost pill and the contact email as a text link (Geist 1rem, underlined on hover), 24 px apart, wrapping on a phone. The email is placeholder copy.
- **Switcher row:** "Cairo" in Data type, Soft Ink, at the left; at the right a sentence of plain links in Nav type, each at least 44 px tall, 24 px apart: "Mourad →", "Labs ↗", "Studio ↗", "Robotics ↗", then "Careers →" only when roles exist, and "Privacy →". The current page is marked `aria-current="page"` and keeps its underline. 48 px of space above and below (32 px below 700 px, where the row stacks and left-aligns).
- **The name, edge to edge:** the same outline, the full viewport width, `100vw / 3.5434` tall (390 by 133 px at 390), filled with the bars of light at full height, its baseline on the page's foot so "Mourad" ends flush; its stems' columns rise behind the rows (see Elevation). Server-rendered CSS only, never joined to the WebGL scene, `aria-hidden`. Nothing in the footer animates. Forced colors draw it solid in `CanvasText` and hide the columns.

### Contact form
/contact: the Page title "Get in touch" (48 px under it the form), then one form that routes to the right arm.
- **Chooser:** a `fieldset` with the legend "I want to…" (Geist 1.25rem/1.4, Warm Paper Ink, 16 px above the options) and four real radios shown as type: "work with Studio", "talk about Labs", "partner on Robotics", "something else", each in Option type, at least 56 px tall, a 6 px dot 12 px before the text. Unchosen: Soft Ink, the dot a 1 px ring in its color. Chosen: Warm Paper Ink, the dot filled, a 1 px underline under the text. Hover lifts an option to Warm Paper Ink. The radio is visually hidden; focus draws the default double ring around the whole option. None is chosen by default.
- **Fields:** labels above inputs in Field-label type, "(required)" in text; inputs at least 48 px tall, 12 px by 16 px padding, Shell Black ground, 1 px Control Border Grey border, radius 0, Body type; the message is a textarea that resizes vertically. Hover (fine pointers) lifts the border to Soft Ink; an invalid field has a Warm Paper Ink border, and its error sits under it in Geist 0.875rem, Warm Paper Ink, read as "Error: …". Fields are 24 px apart; Timeline and Budget sit in a pair 16 px apart (stacked below 700 px). Studio's fields (Project, Timeline, Budget range) and Robotics' (Site or company) show only when their route is chosen, by CSS `:has()`, so it works without script; without `:has()` support, all show. Showing them is instant, never a height animation.
- **Actions:** "Send message" (primary CTA; "Sending…" while pending) and, on the Studio route only when a booking link is set, "Book a call ↗" (secondary).
- **States:** success replaces the form with one sentence in the Note voice ("Thanks, {name}. Your message is with {Studio / Labs / Robotics / us}. We'll reply by email.") in a polite live region; a failure or a rate limit shows one line in Geist 0.9375rem in an assertive region, with the email as a link.
- **Direct line:** 64 px under the form, "Or write to [email]. Cairo." in Geist, Soft Ink, the email in Warm Paper Ink with a Quiet Ink underline.
- **Layout:** the chooser in 5 of 12 columns and the form in 6 at 1024 px and wider; one column below.

### About page
The About title with its one italic word and, 32 px under it, the primary CTA "Start a project ↗" (its name says it opens studio.mourad.com). Then "What we believe": four principles, each a mono number (01–04, Soft Ink; an order, not a statistic), a Geist 600 claim and one Instrument Serif sentence in Soft Ink, two per row at 1024 px and wider. Then the arms diagram followed by the three arms as an inline sentence of links, the founder note, and "Where we work": "Cairo" in Instrument Serif 2.5rem, the live clock, and one line in Geist, Soft Ink. Sections reveal as on the home page.

### Privacy and Careers
/privacy is one article at most 38em: the Page title, `h2`s in Instrument Serif 1.75rem, prose in Geist 1.0625rem/1.6 Soft Ink with bold lead-ins in Warm Paper Ink, links inside prose underlined in Quiet Ink with 11 px of vertical padding for a 44 px target, and a secondary CTA "Get in touch". It is placeholder legal copy throughout. /careers is built and off: with no roles it returns a 404. With roles it shows the Page title, a serif lede, roles grouped by arm (an `h2` with its dot, each role a title in Instrument Serif 1.75rem, location and type in Data type, a summary and "Apply for this role →"), a numbered hiring-steps list and the secondary CTA "Introduce yourself".

### 404
"This page isn't built yet." The wordmark at 320 px (200 px below 700 px) in its bars of light as the home link, 48 px under it the one line in Instrument Serif 2.5rem, then the three arms as an inline sentence of links and the primary CTA "Back to home". At an unknown path it has no masthead (the name is the page's top) and keeps the footer; inside the inner pages (for /careers while it is off) it sits under the compact masthead. A real 404 status, server-rendered, no client script needed, `noindex`.

### Inline links
Links in running text are Warm Paper Ink with a 1 px underline: Quiet Ink at rest inside prose (/privacy, the contact direct line, the form's messages), transparent at rest in lists of links (the nav, the footer, the arm sentences), turning to the text color on hover (160 ms in, 200 ms out). Each reaches a 44 px target, by its own height or by vertical padding that does not move the line.

### Skip links
The first tab stops: "Skip to the three arms" and "Skip to contact" on the home page, "Skip to content" and "Skip to contact" on the inner pages, "Skip to content" alone on the root 404. Each is a Lamp Paper pill with Wall Black text, at least 44 px tall, 16 px from the top-left corner, off screen until it has keyboard focus. Its target takes focus without showing a ring, because it is a place and not a control.

### Focus ring
The default is a double ring that reads on any ground: a 2 px Warm Paper Ink outline 4 px out, over a 4 px Wall Black band. It appears on `:focus-visible` only and is never animated. Nav links narrow it to a single ring 1 px out. Arm cards replace it with a 2 px outline in the arm's accent on the card's edge, plus the grid border. A contact option draws it around the whole option.

### Text selection
Lamp Paper background with Wall Black text.

### Share images
One Open Graph template (`app/_og/template.tsx`, 1200 by 630): Shell Black, the wordmark 1040 px wide filled with 2 px Lamp Paper lines every 4 px over a half-brightness fill, and the page's title in Instrument Serif 64 px, Warm Paper Ink, under it. The apple touch icon (180 by 180) is the wordmark's M in solid Lamp Paper on Wall Black. Titles and descriptions are true statements only; indexing stays off until launch (`15-platform.md`, which also records the security headers).

### Placeholder badge (development only)
A small fixed badge near the bottom-left corner that reads "Placeholder copy · N items" and lists every element marked `data-placeholder` when opened. It is a `<details>` element in Geist Mono 400 at 0.75rem, Soft Ink on Panel Black with a 1 px Hairline border and a 6 px radius. Its module is loaded only when `NODE_ENV` is development, so neither its script nor its styles reach a production page. Placeholder copy is never outlined, tagged or styled differently on the page itself.

## Do's and Don'ts

### Do:
- **Do** draw light as vertical bars from the page tokens `--bar-line` and `--bar-period` on `:root`: a 2 px line every 4 px at 1x, a 1.5 px line every 3.5 px on dense screens, and a 1 px line every 3 px below 480 px wide.
- **Do** keep the content column at `min(1312px, 50svh * 3.5434)` on every page so every block ends on the name's right edge, and update 3.5434 if the wordmark outline is regenerated.
- **Do** lead a card with its arm's name, then one line, then the subdomain row, then the 240 px works band bled to the card's edges.
- **Do** keep the hero's light behind the cards: on the wall, between them, and 28 px under each foot, masked by the letter stems that actually cross it.
- **Do** keep about 17 px of clear wall around every card for its grid border.
- **Do** give each arm its own opacity ramp in the grid border, and draw the faint Robotics levels in `--robotics-dim`.
- **Do** start every entrance from a visible, readable state: sections from 0.7, cards from 0.4, headline lines from 0.45. Only the subline may start from 0.
- **Do** read hover from an element that does not move, and keep hover styles inside `@media (hover: hover) and (pointer: fine)`.
- **Do** show the focused state at once: outline, light and grid with no transition, and no curtain on keyboard activation.
- **Do** give every motion a reduced-motion form that is a finished still: no translation or scale, color and opacity changes at 160 ms, one fixed grid, the works' stills, sections in place.
- **Do** join every surface that moves by itself to the page's motion state, and let Stop settle it to a meaningful frame (the works to their key beats).
- **Do** build the first paint from HTML and CSS only (and the works' committed stills), and let live layers take over from it in one frame.
- **Do** stop every loop when nothing is changing or nothing is seen: draw on demand, rest the grid after 5 s, play the works only in view, and draw nothing off screen or in a hidden tab.
- **Do** keep a slow device on the stills (the works' budget gate) rather than let it drop frames.
- **Do** label Robotics work as Concept wherever it is shown, in the picture and in the accessible name.
- **Do** keep every target at least 44 px tall, extending the hit area invisibly when the control is smaller.
- **Do** separate sections and rows with space; keep one hairline per page.
- **Do** mark anything that is not real with `data-placeholder` and a short label, and track it with the development-only badge.
- **Do** render a content section only when it has real content: Latest with three real items, Careers with real roles.
- **Do** use the three curves and seven durations in `tokens.css`; exits use 200 ms.

### Don't:
- **Don't** set text on an accent ground or use an accent as a text color.
- **Don't** color anything at rest beyond the arm dots and each arm's accent on its own work (and, on touch, the faint held grid).
- **Don't** tint the light in the name, on the wall, under the cards or in the footer. It is paper-white at every moment.
- **Don't** wake more than one arm at a time, and don't dim the other two cards.
- **Don't** put a frame, bezel, drawn stand-in, placeholder illustration or fake UI in a card. The only picture in a card is its works band, per `09-the-works.md`.
- **Don't** draw anything in a card over its text, or give a letter the accent color.
- **Don't** lift, tilt, fill or scale a card, or swap its text, on hover, focus or press.
- **Don't** put a small labeled row above a card's name.
- **Don't** box the light: no rectangle of striations, and no bars that stop on a card's edge.
- **Don't** add a second pointer response to the name: no shimmer, lamp, lean or color. Don't make the works answer the cursor.
- **Don't** replay the works' entrance, or start a scene anywhere but from its phase (or its key beat when stopped).
- **Don't** add a fourth easing curve, and don't use `ease-in`.
- **Don't** animate anything in response to the keyboard, and don't animate a field's height when route fields appear.
- **Don't** draw light as a smooth glow, a mesh gradient or a blur; and don't add drop shadows.
- **Don't** place text over the lit letters, and don't let the falling or rising light behind text exceed the cap.
- **Don't** load the name's WebGL scene on touch devices, with Save-Data, or with reduced motion; don't load the works with reduced motion.
- **Don't** add a library that runs a loop every frame. Outside the works in view, the page requests no animation frames at rest.
- **Don't** let anything move on its own for more than 5 s unless the page's Stop motion control stops it (WCAG 2.2.2).
- **Don't** delay or intercept a card's navigation for the sake of an animation.
- **Don't** outline or tag placeholder copy on the page.
- **Don't** add a second hairline, a box, a divider or a second typeface per role.
- **Don't** add another uppercase tracked label. The Concept tag is the one exception.
- **Don't** put an invented number, date, client or claim on any page. The numbers on the site are the real time in Cairo, the order of the about principles, and the contact form's budget brackets, which are the visitor's options (placeholder until the founder confirms them).
