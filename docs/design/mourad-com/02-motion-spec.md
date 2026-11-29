# mourad.com — motion spec (hero and arm cards)

Status: **approved, revision 2** (22 Nov 2026). Read `01-design-spec.md` first.

**Revision 2.** The hero object is now the wordmark "Mourad", not a glass slab, and the first-paint still is inline SVG and CSS, not an image. Wherever this file says "the lamp", read: the light inside the letters and the shafts falling from them. Rows 8 to 11 of the micro-interaction table were rewritten. Nothing else about timing, easing or budgets changed.

**Skills that informed this file**

| Skill | What it contributed |
| --- | --- |
| `emil-design-eng` | The decision order (should it animate, purpose, easing, duration), the three easing curves, press feedback, hover gating, asymmetric enter and exit |
| `animate` | The gate per effect, "cheapest tool that works", the rule that no curve or duration is invented |
| `choreograph` | Casting (lead, support, decoration, static), one entrance per container, non-uniform stagger, the timeline format in section 3 |
| `find-animation-opportunities` | The four-question gate and the rejected list in section 5 |
| `apple-design` | Motion from the current value, independent X and Y smoothing for the pointer light, reduced motion as a gentler equivalent, no slow oscillations |
| `react-view-transitions` | Route transitions in section 6, checked against the current Next.js guide |
| `animation-performance`, `gsap-performance` | Composite-only properties, CSS for motion that plays while the page is busy, `quickTo` for pointer-driven values, the budgets in section 8 |
| `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-react`, `gsap-plugins`, `gsap-utils` | The implementation column: `useGSAP` with scope and cleanup, `gsap.matchMedia()`, scrubbed ScrollTrigger timelines, CustomEase |

---

## 1. Principles

1. **Light changes, objects barely move.** The page's motion is brightness and color: the lamp comes up, the lamp takes a tint. Translation is small (never more than 28 px) and rotation is rare.
2. **One hero moment.** The lamp coming up on load is the only thing that performs. Everything else is feedback to something the visitor did.
3. **The page is finished at first paint.** Motion starts from a complete, readable page. Nothing waits behind an animation, and no link is ever unclickable.
4. **Stillness is the default.** The mark does not float, spin or breathe. An object that stands still looks heavy and sure of itself.
5. **Every effect names its purpose** (feedback, spatial consistency, state, preventing a jarring change, explanation, or delight). If it cannot, it is on the rejected list.
6. **Reduced motion is a designed state**, not the same page with animations switched off.

---

## 2. Tokens

### Easing

These are the curves from `emil-design-eng` and `animate`. No other cubic-bezier may be added.

| Token | Value | Use it for |
| --- | --- | --- |
| `--ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Anything entering, lifting, or responding to the visitor. The default |
| `--ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | Something already on screen that travels or changes size (the handoff curtain) |
| `--ease-soft` | `cubic-bezier(0.32, 0.72, 0, 1)` | The lamp coming up. The skill names this curve `--ease-drawer`; it is renamed here for what it does on this page |
| `ease` | CSS keyword | Color and opacity changes on hover |
| `linear` | CSS keyword | Scroll-linked values only |

`ease-in` is never used. In GSAP the same curves are registered once with CustomEase: `CustomEase.create("out", "0.23,1,0.32,1")`, `"inOut"`, `"soft"`. Scrubbed scroll tweens use `ease: "none"`.

### Duration

| Token | Value | Use it for |
| --- | --- | --- |
| `--dur-press` | 120 ms | Press feedback |
| `--dur-fast` | 160 ms | Hover color, underline, arrow nudge |
| `--dur-exit` | 200 ms | Leaving a hover state. Exits are faster than entrances |
| `--dur-base` | 240 ms | Card lift, accent fill, subdomain swap |
| `--dur-slow` | 400 ms | WebGL crossfade, lamp tint, route transitions |
| `--dur-entrance` | 700 ms | Headline lines and cards on load. Seen once per visit |
| `--dur-ignite` | 1100 ms | The lamp coming up. Seen once per visit |

Interface feedback stays under 300 ms. The three longer values are for once-per-visit moments only, which the skills allow.

---

## 3. Page-load choreography

### The idea

At first paint the page is a dim room: everything is in place and readable, but the light is low. Then the lamp comes up and the page is lit. There is no loader, so there is nothing to wait for. This is the "loader that becomes the hero" from Active Theory, with the loader removed.

The entrance is pure CSS (keyframes with `animation-fill-mode: both` and a per-element `--delay`). Two reasons:

- It starts at the first frame, before any JavaScript has loaded.
- It runs on the compositor, so it stays smooth while the main thread is busy hydrating. `animation-performance` is explicit that motion during load should not depend on `requestAnimationFrame`.

Nothing starts from `opacity: 0` except the subline. The headline and the poster are visible at first paint, dimmed, so the Largest Contentful Paint is recorded at first paint and not when an animation ends.

### Timeline (milliseconds from first paint)

| Element | Role | Starts | Duration | Motion | Easing | Relationship |
| --- | --- | --- | --- | --- | --- | --- |
| Ground, nav, clock, Contact pill | Static | — | — | None. Present and final at 0 | — | — |
| The still (light in the letters, and the shafts) | Lead | 0 | 1100 | Opacity 0.25 → 1 | `--ease-soft` | — |
| Headline line 1 ("One team.") | Support | 80 | 700 | Opacity 0.45 → 1, rise 12 px | `--ease-out` | Overlaps the lamp: it is being lit |
| Headline line 2 ("Three ways to build.") | Support | 160 | 700 | Opacity 0.45 → 1, rise 10 px | `--ease-out` | Overlaps line 1 |
| Subline | Support | 300 | 600 | Opacity 0 → 1, rise 6 px | `--ease-out` | Overlaps line 2 |
| Labs card | Support | 380 | 700 | Opacity 0.4 → 1, rise 28 px | `--ease-out` | Overlaps the subline |
| Studio card | Support | 440 | 700 | Opacity 0.4 → 1, rise 28 px | `--ease-out` | 60 ms after Labs |
| Robotics card | Support | 480 | 700 | Opacity 0.4 → 1, rise 28 px (keeps its 5°) | `--ease-out` | 40 ms after Studio |
| Placeholder tags, accent dots | Decoration | — | — | None. They ride their cards | — | Carried |
| **CSS entrance complete** | | **1180** | | | | |
| WebGL canvas | Lead (takes over from the still) | When ready, never before 1200 | One frame | A matched swap, not a fade. The still and the canvas have the same brightness, and the name changes hands in a single frame. A crossfade was measured on the recording to dip and then bump by several percent, because two half-faded layers of light do not add up to one | — | Sequence: after the lamp is up |
| Idle shimmer and pointer light | — | At the swap | 800 | Drift speed 0 → 1 | Linear | Follows the canvas |

The stagger gaps shrink (80, 140, 80, 60, 40), which `choreograph` asks for so the group reads as a wave and not a metronome. The lead travels least in distance but most in brightness. The cards travel furthest because they are literally rising from below the edge.

```
ms    0        200       400       600       800       1000      1200      1400      1600
      |         |         |         |         |         |         |         |         |
lamp  ████████████████████████████████████████████████████████▌                          (0.25 → 1)
line1  ·████████████████████████████████████▌
line2     ·████████████████████████████████████▌
sub              ·███████████████████████████████▌
labs                 ·████████████████████████████████████▌
studio                  ·████████████████████████████████████▌
robot.                    ·████████████████████████████████████▌
                                                            ▲ 1180: entrance done
webgl                                                        ░░░ ready? ░░░ ·██████████████████▌ (earliest case)
links  ████████████████████████████████████████████████████████████████████████████████████████  clickable from 0
```

### What never happens

- **No loading screen.** The limit in `CLAUDE.md` is 1.5 s. This design uses 0 s. The scripted entrance ends at 1.18 s.
- **WebGL never blocks.** It is requested after hydration, at idle. If it takes four seconds, or never arrives, the visitor has had a finished page the whole time.
- **Interaction is never locked.** All links are real anchors in the server HTML and work from the first frame.

### What doesn't move, and why

- **Nav, clock, Contact pill.** Chrome is static. A staggered nav is a second entrance competing with the lamp.
- **The mark itself.** It does not scale or slide in. Only its light changes. An object that pops in reads as a graphic, and one that is revealed by light reads as a thing.
- **The words inside the headline.** Two lines, two beats. See "Headline entrance" below.
- **Accent dots and placeholder tags.** Decoration rides its container. One entrance per container.
- **The Robotics card's rotation.** It is rotated from the first frame. Rotating it in would be a second asymmetric move.

### Feel check (cannot be judged from code)

- Does the brightness change read as a lamp coming up, or as an image fading in? Scrub 0 to 600 ms on the recording. If it reads as a fade, raise the starting opacity toward 0.35 and lengthen nothing.
- Do the three cards read as one rise? Step frames 380 to 700 ms.
- Is the swap to the canvas invisible? Measured on the load recording: the average brightness of the name changes by about 2% at the swap. Step frames around it for any shift in the striations.

---

## 4. Micro-interactions

Hover effects are wrapped in `@media (hover: hover) and (pointer: fine)`. Focus states appear instantly, because keyboard actions are never animated.

| # | Trigger | Element | Properties | Duration | Easing | Reduced motion | Implementation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Hover | Nav link | Underline opacity 0 → 1 (`text-decoration-color`) | 160 ms in, 200 ms out | `ease` | Same. It is a color change | CSS transition |
| 2 | Focus-visible | Nav link | Double focus ring | Instant | — | Same | CSS |
| 3 | Hover | Contact pill | Background transparent → `--paper`, text `--ink` → `--black`, border → `--paper` | 160 ms in, 200 ms out | `ease` | Same | CSS transition |
| 4 | Press | Contact pill | `scale(0.97)` | 120 ms | `--ease-out` | No scale. The fill is the feedback | CSS `:active` |
| 5 | Focus-visible | Contact pill | Double focus ring | Instant | — | Same | CSS |
| 6 | The minute changes in Cairo | Clock dot | Opacity 1 → 0.35 → 1, once | 600 ms | `ease` | No pulse | CSS class toggled by the clock's timer |
| 7 | The minute changes in Cairo | Clock digits | Text swap, no animation | Instant | — | Same | React state, once a minute |
| 8 | Always, while visible | Wordmark, idle | The letters do not move. The bars of light inside them shimmer with the field (row 12) | Continuous, slow | — | Frozen | Shader uniform `uTime` |
| 9 | Pointer move | The lamp behind the wall | Lamp position toward the pointer × 0.35 of the viewport. Letters near it brighten up to +30%. Smoothing `1 − exp(−4·dt)` per frame (about 0.064 at 60 fps), X and Y independent | Continuous | Exponential smoothing | Fixed at center | R3F `useFrame`, reads a shared signals object, writes uniforms |
| 10 | Pointer move | Letter depth | The lit inner edge of each letter moves to the side facing the lamp (a 2 px edge), and the shafts lean up to 6 px. Smoothing `1 − exp(−2.5·dt)` (about 0.041 at 60 fps), so depth trails the lamp | Continuous | Exponential smoothing | No change | R3F `useFrame` |
| 11 | Scroll | Wordmark light | Strength 1 → 0.88 (it recedes only slightly: the name is still on screen when the cards are in full view). The letters themselves scroll away with the page | Scrubbed over the hero's exit | `linear` | Not scrubbed. Static | GSAP ScrollTrigger scrub writing the signals object |
| 12 | While there is activity | Striations, idle | Each bar's brightness varies by ±10% from a slow noise that drifts upward. No global pulse. After 5 s with no pointer, hover or scroll activity the shimmer eases to rest over 1.2 s and drawing stops; any activity brings it back over 0.8 s | Until it settles | Linear ramp | Frozen | Shader, `uTime` and `uShimmer` |
| 13 | Pointer move | Striations | Bars within 180 px of the pointer's x brighten up to +12%, sharing the pointer light's smoothing | Continuous | Exponential smoothing | Off | Shader, `uPointer` |
| 14 | Scroll | Striations | Overall strength 1 → 0.88, with the light in the name (row 11) | Scrubbed | `linear` | Static | GSAP ScrollTrigger scrub → `strength` |
| 15 | Hover | Card | Rise 16 px | 240 ms in, 200 ms out | `--ease-out` | No rise | CSS transition on `transform` |
| 16 | Hover | Card shell | Accent layer slides up from below the shell, `translateY(100% → 0)`, clipped by the shell's rounded edge, under the inner panel. A slide, not `scaleY(0)`, so nothing appears from nothing | 240 ms in, 200 ms out | `--ease-out` | Opacity 0 → 1, 160 ms, no slide | CSS transition on `transform` |
| 17 | Hover | Card action text | "Enter Labs" slides up and out, "labs.mourad.com" slides up and in, each by its own height, inside a clipped line | 240 ms | `--ease-out` | Opacity crossfade, 160 ms | CSS transition on `transform` and `opacity` |
| 18 | Hover | Robotics card | Rotation 5° → 0° | 240 ms in, 200 ms out | `--ease-out` | Stays at 5° | CSS transition, same `transform` as the rise |
| 19 | Hover, press on touch, or focus | The light in the name | Tint toward the arm accent (up to 35%), that card's gel 14% → 45%. On keyboard focus the change is instant | 400 ms in, 400 ms out; 0 on focus | `"out"` | Tint only, 160 ms, on the still through CSS `:has()` | `gsap.to` on the signals object, inside `contextSafe`. The still does the same in CSS with no JavaScript |
| 20 | Focus-visible | Card | The hover end state with no transition, plus the double focus ring around the card | Instant | — | Same | CSS `:focus-visible` with `transition: none` |
| 21 | Press | Card shell | `scale(0.985)` | 120 ms | `--ease-out` | No scale. On touch the fill appears on press | CSS `:active` |
| 22 | Page load | Headline | See "Headline entrance" | 700 ms | `--ease-out` | Opacity only, 300 ms, both lines together | CSS keyframes |
| 23 | Scroll | Hero | See "Hero exit on scroll" | Scrubbed | `linear` | Nothing is scrubbed | GSAP ScrollTrigger |
| 24 | Hover on the parent link | ↗ arrow | `translate(2px, −2px)` | 160 ms in, 200 ms out | `--ease-out` | No movement | CSS transition |
| 25 | Hover on the parent link | → arrow (later pages) | `translateX(3px)` | 160 ms in, 200 ms out | `--ease-out` | No movement | CSS transition |

No row uses `transition: all`. Every transition names its properties. Only `transform` and `opacity` move; color changes are limited to small elements (nav links, the pill).

### Headline entrance: by line, not by word

The headline is two sentences: "One team." and "Three ways to build." Two sentences are two beats, so the entrance has two parts, 80 ms apart.

Word-by-word was rejected:

- Six words on a stagger read as a queue. The visitor waits for the sentence to finish assembling before they can read it.
- It is the most common generated-page entrance, and it draws attention to the technique.
- It needs a text-splitting step that conflicts with `text-wrap: balance` and with painting the headline at the first frame.

The italic word gets no treatment of its own. The italic is already the emphasis.

### Hero exit on scroll

The page scrolls about 230 px on desktop as the cards come fully into view (further on phones, where the cards stack). The exit is scrubbed to that distance: start at scroll 0, end when the cards' top edge reaches 35% of the viewport.

| Layer | What it does | Speed against the scroll |
| --- | --- | --- |
| Cards | Move with the page. They are in normal flow | 1× |
| Headline and subline | Rise 28 px. They do not fade: at the end of this short scroll they are still on screen and must stay fully legible | Slower than the cards, so they fall behind them |
| Wordmark and dateline | Scroll away with the page | 1× |
| Light in the letters | Strength 1 → 0.88 | — |
| Striations | Phase drifts up, strength 1 → 0.5 | 0.3× |
| Nav | Scrolls away with the page. It is not sticky in this build | 1× |

What it says: the light recedes as the visitor moves on to the cards, and the cards become the brightest thing on screen. Nothing is pinned. Nothing changes the scroll speed.

Implementation: one `gsap.timeline({ scrollTrigger: { trigger: hero, start: "top top", end, scrub: true } })` with `ease: "none"` on every tween, built inside `gsap.matchMedia()` under `(prefers-reduced-motion: no-preference)`, inside `useGSAP` scoped to the hero. Lenis drives the scroll position and calls `ScrollTrigger.update`. DOM layers get `transform` and `opacity` only. WebGL layers read two numbers from the signals object.

---

## 5. Opportunities considered, and rejected motion

Run as `find-animation-opportunities` against this design (there is no code yet, so locations are elements rather than files).

### Kept (ordered by leverage)

| # | Element | Purpose | Frequency | Motion |
| --- | --- | --- | --- | --- |
| 1 | The lamp on load | Delight, and it explains the page's idea | Once per visit | Section 3 |
| 2 | Card hover: lift, fill, lamp tint | Feedback and state: which arm you are about to enter | Occasional | Rows 15 to 19 |
| 3 | Card to subdomain handoff | Spatial consistency across two origins | Rare | Section 6 |
| 4 | Press feedback on the pill and the cards | Feedback | Occasional | Rows 4 and 21 |
| 5 | Hero exit on scroll | Preventing a jarring change as the cards take over | Occasional | Row 23 |
| 6 | Clock dot pulse on the minute | State: a minute passed in Cairo | Once a minute | Row 6 |

### Rejected

- **Per-word or per-character headline reveal.** Fails Purpose and Speed: it delays reading and only "works" as a slow, showy move.
- **Idle rotation, float or breathing on the mark.** Fails Purpose ("it looks cool"). `apple-design` also warns against slow looping oscillations, and `CLAUDE.md` rule 4 is wary of anything that loops forever.
- **Custom cursor and magnetic buttons.** Fails Function: decoration on the control the visitor is trying to use.
- **3D tilt of cards toward the pointer.** Fails Purpose. The lift and fill already say "this one".
- **Dimming the two cards that are not hovered.** Fails Function: the three calls to action are equal, and dimming two reads as disabling them.
- **Staggered nav entrance.** Fails `choreograph` rule 1: one entrance per container.
- **A blinking colon or a constantly pulsing dot in the clock.** An infinite loop on data the visitor reads.
- **A progress counter or loading line** (Immersive Garden). There is nothing to load before the page is usable.
- **Pinning the hero or changing scroll speed.** It puts a delay between the visitor and the only call to action.
- **Particles or a starfield** (Active Theory, FluxEdit). A second texture competing with the striations.
- **Device-tilt control of the light on phones.** It needs a permission prompt on iOS for a decorative effect.

### Verdict

This page needs very little motion: one authored moment on load, one coupled response on the cards, and honest feedback on press. The highest-leverage item is the card hover tinting the lamp, because it ties the call to action to the hero object and no other page has it.

---

## 6. Transitions

### Between routes on mourad.com

Not built in this phase, because `/` is the only route. Specified so the next page is built on it.

Checked on 22 Nov 2026 against the Next.js guide "Designing view transitions" (last updated 18 Nov 2026) and the registry (`next` 16.4.6, `react` 19.3.1):

- View transitions work in the App Router **with no configuration**. React 19.3 ships `<ViewTransition>` and `addTransitionType`. Do not add `experimental.viewTransition` and do not install `react@canary`.
- `<Link>` and `router.push()` navigations are transitions, so `<ViewTransition>` activates on its own. `transitionTypes` is available on `next/link` and on `router.push` and `router.replace`.
- The browser's Back and Forward buttons do not animate. That is by design, and we leave it.
- Browser support: Chromium 125+, Safari 18.2+, Firefox 144+. Elsewhere the page swaps with no animation.

Design, following the `react-view-transitions` skill:

- `/`, `/about`, `/careers` and `/contact` are siblings. Sibling navigation gets a **crossfade, not a directional slide**, because a slide would imply a depth that is not there.
- Each `page.tsx` wraps its content in `<ViewTransition enter="page-in" exit="page-out" default="none">`. The wrapper goes in the page, never in the layout.
- The nav lives in the layout and is anchored with `viewTransitionName: "site-nav"` and `animation: none`, so it holds still while the content changes.
- Timing: old content out in 150 ms, new content in over 210 ms after a 150 ms delay, both on `--ease-out`. The Next.js guide's own example uses `ease-in` for the exit; this spec does not, because `ease-in` is banned in section 2.
- `::view-transition { pointer-events: none; }` so clicks during a transition are not lost.
- Reduced motion: the guide's recipe, with all view-transition durations set to 0 s.
- No shared-element morph for now. The one candidate is the mark on the 404 page; decide when that page is designed.

### To the arm subdomains

`labs.mourad.com`, `studio.mourad.com` and `robotics.mourad.com` are different origins. Neither React's `<ViewTransition>` nor cross-document view transitions (`@view-transition`) carry across origins. So the handoff is two separate animations that meet on a state that is trivial to match: **a viewport filled with one flat color**.

**Exit, on mourad.com** (built in Phase 2):

1. The visitor clicks a card. The link is a normal anchor and its navigation is **not** intercepted or delayed. The browser starts loading the arm site immediately.
2. On the same click, a layer in the arm's accent opens out from the card's own rounded shape to cover the viewport: a `clip-path` inset over 480 ms on `--ease-in-out`. The masthead, the statement and the cards fade to 0 in 200 ms. The light goes to the full accent.
3. The old page keeps painting until the new document commits, so the animation plays for as long as the network takes. If the arm site answers in 100 ms, the fill is cut short, and that is fine because of step 4.

**Entrance, on the arm site** (a reusable piece in `packages/ui`, specified here, built with the first arm site):

4. A small inline script in the arm site's `<head>` checks `document.referrer`. If the visitor came from `mourad.com`, it sets `data-from="mourad"` on `<html>` before first paint. The first paint is then a full-viewport curtain in that arm's accent, with a matching `theme-color`.
5. The curtain slides up and away (`translateY(0 → −100%)`, 600 ms, `--ease-in-out`) and the arm site's own entrance begins 150 ms after the curtain starts.

**How they connect.** The cut between the two documents happens while the screen is one flat color in both, so the visitor sees one continuous move: the card grows, the color holds, the color lifts off the new site. Nothing is put in the URL. No storage or cookie is used.

**Edge cases.**

- A modified click (Ctrl, Cmd, Shift, middle button) opens a new tab. No curtain.
- Keyboard activation (Enter on a focused card) navigates with no curtain, because keyboard actions are not animated.
- Returning with the Back button can restore mourad.com from the back-forward cache with the curtain still up. A `pageshow` handler with `event.persisted` clears it.
- A direct visit to an arm site has no referrer from mourad.com and gets the arm site's normal entrance.
- Reduced motion: no curtain on either side.

---

## 7. Reduced motion

With `prefers-reduced-motion: reduce`, the visitor gets a designed still page:

| Area | Standard | Reduced |
| --- | --- | --- |
| Hero visual | The still, then live WebGL | The still only, fully lit from the first frame. WebGL is never loaded, which also saves the download |
| Load | The lamp comes up over 1.1 s, lines and cards rise | Headline, subline and cards fade from 0.6 to 1 together over 300 ms. No movement. No stagger |
| Mark and striations | Shimmer, pointer light, tilt | Frozen. The lit still is the hero |
| Card hover | Lift, bottom-up fill, text slide, lamp tint | No lift. The fill and the text swap crossfade in 160 ms. The lamp tint is a CSS color layer over the poster that appears with the fill |
| Robotics card | Straightens on hover | Stays at 5°. A static rotation is not motion |
| Press | Scale | No scale. The fill is the feedback |
| Scroll | Lenis smoothing, scrubbed exit | Native scrolling. Nothing is tied to scroll |
| Clock | Dot pulses on the minute | Digits change. No pulse |
| Subdomain handoff | Accent curtain | Plain navigation |
| Route transitions | Crossfade | Instant swap |
| Focus rings, underlines, pill fill | As specified | Unchanged. They are color changes that aid use |

How it is wired: CSS uses `@media (prefers-reduced-motion: reduce)`. GSAP uses `gsap.matchMedia()`, so its tweens and ScrollTriggers are reverted automatically if the setting changes while the page is open. The WebGL island checks the media query before it imports anything.

---

## 8. Performance

### Budgets per effect

| Effect | Driver | Budget | How it stays inside |
| --- | --- | --- | --- |
| Load entrance | CSS keyframes | 0 ms of main-thread work per frame | `transform` and `opacity` only. Compositor |
| WebGL scene, desktop | R3F, one canvas | 4 ms GPU per frame at 1440×900, device pixel ratio capped at 2 | Two draw calls: one full-screen triangle and the mark. No post-processing, no render targets, no shadows, no textures. Procedural noise, two lookups per pixel at most |
| WebGL scene, phone | Not loaded | 0 | Touch devices keep the still |
| Per-frame JavaScript | `useFrame` | 0.5 ms | Mutates uniforms through refs. No React state inside the frame loop, ever |
| Pointer tracking | One passive `pointermove` listener | 0.1 ms per event | Writes two numbers to the signals object. The smoothing happens in the frame loop |
| Scroll exit | GSAP ScrollTrigger scrub | 0.3 ms per scroll frame | Three DOM transforms and two numbers. Lenis runs on GSAP's ticker, so there is one `requestAnimationFrame` loop on the page, not three |
| Card hover | CSS transitions | 0 ms of main-thread work | `transform` and `opacity`. No `box-shadow` animation, no `filter`, no `backdrop-filter` |
| Lamp tint | `gsap.to` on the signals object | 0.1 ms per frame for 400 ms | One tween at a time. A new hover overwrites the old one |
| Clock | One timer | One state update a minute | The timer is aligned to the minute boundary |

`will-change` is not set anywhere at the start. It is added only to an element that shows a measured 1 px shift or dropped frames.

### What pauses

- **At rest:** the scene draws on demand (`frameloop="demand"`). Once the shimmer has settled and the lamp has stopped moving, no frames are produced at all until the pointer, a hover, a press or a scroll wakes it. Nothing on the page moves for more than a few seconds on its own (WCAG 2.2.2).
- **Hero off screen:** an IntersectionObserver stops the R3F frame loop (`frameloop="never"`) when the hero is not visible, and restarts it on return.
- **Tab in the background:** `visibilitychange` stops the frame loop and Lenis. The clock keeps its timer and corrects itself when the tab returns.
- **Page restored from the back-forward cache:** the loops restart on `pageshow`.
- **Labs card experiment:** its own IntersectionObserver. It only animates while the card is on screen and the pointer is over the card.

Nothing on the page runs continuously while it cannot be seen.

### Device tiers

| Tier | Detected by | Gets |
| --- | --- | --- |
| Still | Reduced motion | The still only. No WebGL, no GSAP, no Lenis |
| Still with motion | Touch devices (no fine pointer), or `Save-Data`, or no WebGL, or `deviceMemory` of 2 GB or less, or a lost WebGL context | The still, plus the GSAP layer: press tint, scroll exit, handoff. No WebGL download |
| Live | Fine pointer | WebGL at device pixel ratio up to 2, everything |

A frame monitor watches the first two seconds of live frames. If the median frame takes longer than 40 ms (slower than a steady 30 fps), it first drops the device pixel ratio to 1. If that is not enough, it fades the canvas out and leaves the poster. It measures time, not frame counts, so a phone in Low Power Mode running a steady 30 fps is left alone.

The plan mentions a looping video as the fallback for the striations. This spec uses the still instead: it is the first paint anyway, it costs no extra bytes, and a video would loop forever. Flagged as a deviation.

### JavaScript budget

Under 200 KB (compressed) before WebGL. The WebGL chunk (`three` and `@react-three/fiber`) and the motion chunk (`gsap`, ScrollTrigger, CustomEase, Lenis) are both loaded after hydration at idle and are not part of the first load. The first load is the framework runtime plus the clock.

### How each is measured in Phase 2

- **LCP, total blocking time, layout shift:** Lighthouse, mobile preset, against the production build.
- **First-load JavaScript:** the route's first-load size from `next build`, cross-checked in the Network panel.
- **Frame cost:** a Chrome Performance trace with 4× CPU throttling over load, hover and scroll, plus a `long-animation-frame` observer in development.
- **GPU cost:** the frame monitor's own numbers, logged in development.
- **Pausing:** scroll the hero away and switch tabs, then confirm in the Performance panel that no frames are produced.
- **Not measurable from this machine:** behavior on a real mid-range phone. A fast laptop hides most problems. This will be reported as "verified from code and desktop trace, needs a device recording", not as passed.

---

## 9. As built

`DESIGN.md` at the repo root is the record of what shipped. Where this spec and the code differ, the code is right. The differences found by the documenter's audit:

- **Light on load.** The letters come up from 0.22 opacity; the shafts from 0.03 to 0.13.
- **Fill mode.** `animation-fill-mode: backwards`, so transitions work normally once an entrance has finished.
- **CustomEase.** Only "out" and "inOut" are registered in GSAP. The soft curve is used in CSS only.
- **`--dur-slow`.** Used for the lamp tint and for the still's shafts and gels stepping back. The canvas itself does not fade in.
- **Nav link focus.** A single ring at offset 0, not the double ring.
- **Scroll exit.** Ends at the maximum scroll (`end: "max"`). One DOM transform (the statement, 28 px) and one strength value going to 0.88. There is no phase drift in the striations.
- **Scene.** One draw call (a full-screen plane) with two textures: the wordmark mask and the stem profile. The pointer uniform is `uLamp`.
- **Labs card.** CSS hover only. It has no script and no observer.
- **Card transitions.** The individual `translate`, `rotate` and `scale` properties, not `transform`.
- **Not measured.** The 4 ms GPU budget has not been re-measured at device pixel ratio 2, and nothing has been measured on a real phone, in Safari or in Firefox.
