# 22 · Scroll pins: News and How we work

Status: founder decision, 7 Dec 2026. Direction pinned; `seed: none (pinned)`. Builds on 21-touch-press.md.

**Why:** visitors who never hover or press never see the News images switch on or the commission drawings. Scrolling now steps through both sections, so everyone sees them.

## 1. The pin (shared: `app/_site/pin-scroll.ts`, `pin.module.css`)

- **Structure:** a pinned part is a *track* holding a *sticky* box and one *marker* per state.
  - **Track:** `100svh + (n − 1) × step` tall, where `step` is `80svh`.
  - **Sticky box:** `100svh`, content centered.
  - **Markers:** at `k × step`.
- **Stepping, one state per gesture,** handled by `pin-scroll.ts` and only inside a pinned track. Native snapping was tried first, but `proximity` with `snap-stop` held the wheel at the current marker.
  - **Wheel:** the first event of a gesture moves to the next state with a smooth scroll. The rest of that gesture, inertia included, is held.
  - **What ends a hold** (founder report, 7 Dec 2026: the scroll got stuck): the hold never traps the page. It ends when any of these happens:
    - the wheel rests for 180 ms;
    - the step has landed (520 ms) and a new push arrives: a mouse notch (a delta of 50 px or more), a swipe speeding up again, or a turn the other way;
    - it has lasted 2 s;
    - the step has landed and the next event would carry the page past the track's end.
  - **Result:** a fast wheel spin steps about every half second, and a trackpad swipe with its inertia steps once.
  - **Touch:** the finger scrolls freely. On release, the page settles one state on from where the touch began.
  - **Keys and the scrollbar:** once scrolling stops inside a track, the page settles on the nearest state.
  - **Arriving:** coming from above stops at the first state, and from below at the last.
  - **Past the ends:** scrolling is free.
- **State:** the state is `round(scrolled into track ÷ step)`, clamped. Before the track it is the first state, after it the last.
- **Only when it fits.** The pin turns on only if the sticky content fits the viewport height. Otherwise the section scrolls normally and keeps its hover and press behavior. Without JavaScript nothing is pinned.
- **Turning on and off keeps the view still.** When a pin turns on or off (a resize, or the brief form opening), the scroll position is corrected so the content does not jump.

## 2. News

- **Desktop and tablet (≥ 700 px): the list, pinned.** The section header and the board (ruler, rows, preview) pin together. Each scroll step makes the next row the previewed one. That moves `data-on`: the row, its ruler stem, and its bento with its tiles, whose images switch on with the billboard lamps (21, section 6). Hover still picks a row, and the next scroll step takes over again.
- **Phones (< 700 px): one project at a time.** The section title and the ruler pin at the top, with one project below.
  - **Image:** the image does not move. The incoming project's engraved still replaces the outgoing one at once, then its lamps switch on (21, section 6).
  - **Details:** the date, arm and title slide like a carousel, 100vw across, clipped to the row, in `--dur-slow` with `--ease-out`.
  - **Direction:** projects before the current one wait off to the left and later ones off to the right, so scrolling down slides in from the right and scrolling up from the left.
  - **Summary:** with a project to itself, the row also shows its summary under the title (founder, 7 Dec 2026). It slides with the other details, and outside this view it stays hidden.
  - **Hold:** a finger held on the project still works.
- **Reduced motion, or Stop motion:** projects swap at once.

## 3. How we work

- **Pinned on every width, with four states:** Brief, Proposal, Build and Launch.
  - **700 px and up:** the whole section pins, centered: the title, its line and Start a project stay on screen with the steps (founder, 7 Dec 2026).
  - **Phones:** only the steps pin, because the section does not fit a phone's screen. The header scrolls away above them.
  - **Mechanics:** each width has its own track (`data-pin-media`), and only one is live at a time.
- **No default step.** Proposal is no longer lit by default. The first step lights, and draws where drawings run (desktop with a mouse, and phones), as the steps come into view. Each scroll step carries the line to the next step: along the row on desktop, down the column on phones.
- **Hover and press:**
  - On desktop, hover still picks a step. Leaving the steps returns to the scrolled step and no longer erases the line.
  - On touch, press still picks a step. The next scroll step takes over again.
- **Off screen:** the line clears, as before, and the current step is drawn again on return.
- **Start a project:** opening the brief form turns the pin off first, so the stage measures the steps' own height and the form scrolls normally. Closing turns it back on.
- **Phones in pin mode:** each step's bottom padding is 16 px instead of 24 px, so the four steps fit a phone screen.
