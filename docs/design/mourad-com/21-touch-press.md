# 21 · Touch: what stands in for hover on phones

Status: founder decision, 7 Dec 2026. Direction pinned; `seed: none (pinned)`.

**Why:** the hover effects were built for a mouse and were gated to it (`pointerType === "mouse"`, `(hover: hover)`), so on phones they never showed. Each one now has a touch equivalent.

**Rule:** desktop does not change. Every touch path listens only to touch and pen input (`pointerType` is not `"mouse"`, or touch events). The steps go further: they only listen where the desktop drawings are off. Mouse hover, keyboard focus and reduced motion behave exactly as before.

## 1. Hero arm cards: hold

- **Trigger:** a finger held on a card for `HOLD_MS` (160 ms) shows the card's hover state: the grid wakes from its faint resting state and the arrow lifts.
- **Swipes count.** A swipe that starts on the card is a hold too, so the state shows while the finger is down, even when the page scrolls.
- **Implementation:** this uses touch events, not pointer events, because a scroll does not cancel them.
- **Release:** lifting the finger returns the card to rest.
- **Tap:** a tap shorter than the hold navigates at once, as before.

## 2. Buttons: hold, and press before acting

- **Hold:** a finger held still on a button for `HOLD_MS` lights its squares. The glow follows the finger.
- **Swipes don't count.** Moving more than 10 px, or a scroll taking over (`pointercancel`), drops the state.
- **Press:** a tap lights the squares first. Then the link navigates, or the form opens, after the squares have had time to dissolve in: 320 ms, or 120 ms under reduced motion or Stop motion. A hold that is already lit only waits out whatever is left of that time.
- **Scope:** this covers every site button (`ButtonSquares`) and Start a project (`Proposal`), whose lit squares carry into the form's growth.
- **Code:** `packages/ui/src/press.ts`.

## 3. How we work steps: press to select

- **Where:** wherever the desktop drawings are off, which means under 1024 px or without a fine pointer.
- **Press:** pressing a step makes it the lit step, in place of the hover on desktop. That is the rail segment in Studio color, plus the number and title in ink.
- **It stays selected** until another step is pressed. Scrolling away does not clear it.
- **Before any press,** the focal step (Proposal) is lit, as before.
- **No drawings:** the art band stays desktop-only.

## 4. Section numbers removed

The `01`, `02` and `03` above the home page's section titles are gone, on every width. This covers News, How we work and the founder's line. Step numbers inside How we work and the numbers on the brief form stay, because they number steps, not sections.
