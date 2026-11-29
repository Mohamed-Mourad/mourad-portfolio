# Prompt 05: creature worlds, founder fixes and a stop control

How to run: open Claude Code at the repo root and paste everything below the line. Branch `feat/creature-polish` from `feat/creature-worlds`.

---

Prompt 04 is built: the three worlds roam in the arm cards (`docs/design/mourad-com/06-creature-worlds.md`). The founder has reviewed it. Fix what is below, then update 06. Add a section "Changed after founder review (prompt 05)" with every change and its reason, and point 06's superseded lines at it.

The founder's screenshot is `docs/design/mourad-com/screens/founder-note-05-cards.png`, the three cards at about 2040 px wide.

## 1. The falling light must not cover the cards

The light columns that fall from the MOURAD letters cross the cards on top of the worlds: bright vertical bars over the creatures and the ground. They make the cards' content harder to see. This is `.card::before` in `apps/mourad/app/_hero/Hero.module.css`. It sits at z −1 inside the card, over the world at z −2, and its mask gathers it to full strength at the card's foot, exactly where the creatures live. On hover it rises to 0.4.

- **Nothing from the hero's light is composited over a card's content**: not the world, not the creature, not the text. The light belongs below and around the cards. It still falls on the wall (`.shafts`), through the gaps between the cards, and in the short "light under a door" tail below each card's foot.
- **Inside a card, choose one option and record why in 06:**
  - **(a) The light is not drawn inside the card at all.**
  - **(b) The world receives it as its own light.** Pass the stems mask into the lines pass and let it brighten the world's backdrop and ground faintly in those columns. It must be depth-correct: behind the creature, never on it, and inside the text caps of 06 section 1.

  Ship (b) only if it reads as light falling in the world and the critique agrees. Otherwise ship (a).
- **Check every layout.** At 1920, 1440, 1024 and 768 px and on phones, make sure neither `.shafts` nor `.stage` paints over any card, including stacked layouts where the 62svh shafts reach the first card.
- **Retire the hover brightening** of the light inside the card. The grid border is the hover frame.

## 2. The creature never leaves its card

Sometimes a creature goes off its card. It happens most with the butterfly; in the screenshot the butterfly and the spider are both cut by the right edge.

- **Rule: no part of the creature is ever outside its card.** That means every part of it:
  - wings at full span
  - legs, antennae and arm tips
  - anything it carries

  It may touch an edge at most. The card is its whole rectangle: left, right, bottom and top. The text area is inside it, and 06's text governor still limits time over the text.
- **The frame follows the creature.** Each frame:
  - Project the creature's bounds through the card camera.
  - Pan the camera with a soft dead-zone follow, horizontally and, where the world allows, vertically. Nothing moves while the creature is inside an inner safe area; near the edges the camera eases along just enough to keep it in.
  - Normal motion keeps a margin of at least 12 px. Only fast moves (a flee, a jet, a pounce) may reach the edge, and never past it.
  - The pan is a spring: no jitter, never faster than the creature, and frame-rate independent.
  - Under reduced motion it snaps.
  - The spider's camera is fixed today. It gets the same follow.
- **The world must keep up.** Following further means the edge-coverage rule of 06 must still hold: no empty space on any side at the new camera extremes. Wherever extending the overscan is not reasonable, keep the creature out of places the camera cannot show. Clamp its roaming targets, flight paths, flee destinations and pounce landings, in card mode only, to the area where its whole body can be framed. It turns back before it gets there, as an animal at the edge of its territory would, not by hitting a wall.
- **Narrow cards.** At the 272 px card the butterfly's full span must fit with margin. If it can't at `S = band / 2.2`, scale it down for narrow cards only and record the exception in 06 (it overrides the height-only framing rule).
- **Test it.** Add `scripts/review/worlds-frame.mjs`. It runs each creature for 3 minutes of roaming plus scripted hover play (every interaction and every startle, several times) at each card width: 272, 405, 607 and 959 px. It logs per frame how far the creature's projected bounds go past the card rectangle. **Gate: 0 px past the edge in every frame.** Also log the share of frames within 12 px of an edge. Rerun `worlds-edges.mjs` at the new camera extremes.

## 3. A stop control

The creatures now move on their own indefinitely, beside other content. WCAG 2.2.2 (Pause, Stop, Hide) requires a way to stop them, and the OS reduced-motion setting does not count as that mechanism. The founder wants a stop control with a specific behaviour: **each creature first goes to the centre of its card, then everything stops completely.**

- **One control for the page.** It stops every motion on the page that starts by itself and lasts more than 5 s: the three creatures and anything else you find in an audit of the hero (list it in 06). Brief, user-started feedback, such as the grid ripple on hover, can stay.
  - It is a real `<button>`, placed near the cards and before them in the DOM and tab order, so it is reached before the moving content.
  - Its name changes with its state: "Stop motion" / "Play motion", no `aria-pressed`. Small mono type in the hero's voice, a visible focus ring, and the same control on touch.
  - Use `/impeccable shape` (pinned direction) and `frontend-design` for its form and place. It should look as if it was always part of the hero, not a media-player widget.
- **Stopping, per creature:** the creature finishes or abandons what it is doing and goes to the centre of its card using its own locomotion, never by cutting or sliding. Meanwhile the camera eases back to its default framing, so the creature ends horizontally centred in the card, on its ground in the band.

  | Creature | Goes | Ends |
  | --- | --- | --- |
  | Butterfly | Flies to a perch at the centre (add a flower or twig there if the world has none) | Wings folded, side-on, as in its rest pose |
  | Spider | Walks to the bench centre. The arm finishes its move and parks; a dropped or carried LED is set down | Facing the viewer, legs settled, eyes dim |
  | Octopus | Crawls to the centre of the sand. If it is in its jar or in cover it comes out first; the crab goes to its hiding place, the worms open | Perched, arms relaxed on the sand, eyes open |

  - **Limits:** the move takes at most 4 s, or 6 s if the octopus must leave its jar first.
  - **Then everything stops:** the creature's own ambient motion (breathing, arm ripple, blinking), the world's (grass wind, marine snow, jellies, light shafts, the spider's LEDs) and the loops. The last frame stays.
  - While it is stopping, the button reads "Stopping" and stays operable: pressing it again plays at once.
- **Playing** eases back into roaming from the centre pose, with the 1.0 s ease-in of 06.
- **While stopped:** no creature moves, including on hover or focus. The grid border still answers the pointer.
- **Remember the choice.** Store it in `localStorage` (`mourad:motion = stopped | playing`) and apply it before any creature mounts.
- **Reduced motion:**
  - With `prefers-reduced-motion: reduce` and no stored choice, the page starts stopped.
  - Stopping under reduced motion is one cut to the centre pose, one frame, with no walk or flight.
  - The control is still shown, so the visitor can choose motion.
- **The stills become the centre pose.** Regenerate them with `scripts/creature-stills.mjs`. The first paint then matches the stopped state exactly. When playing, roaming eases in from that same pose, so the still-to-live swap stays pixel-exact either way. Update 06 section 7.

## 4. Other issues the founder's review found

1. **Labs reads murky at rest.** With no lantern, the octopus is dim among dark rocks, and the jar reads as a dark box rather than a jar.
   - At rest the octopus must be the clearest thing in the band.
   - The jar must read as a jar: rim, lip and rounded body, perhaps by catching a little of the downwelling light on its glaze.
   - Compare with `experiments/creatures/worlds/octopus/preview.png`, and keep the deep, dark water.
2. **Studio's grass reads as white static.** The sward is a field of bright single-pixel speckle that competes with the butterfly. Check it at DPR 1 and 2 and calm it: fewer, softer highlights, less aliasing in the lines pass over the blades. Give the flowers enough presence to read as flowers while staying smaller than the butterfly.
3. **A dev overlay in the screenshot** (bottom left, "copy · 5 items") must not exist in production builds. Confirm where it comes from and that it is dev-only.

If your own review finds more, fix it under this section and list it.

## Review gates (all must pass; fix every finding and re-run until clean)

1. **Build:** typecheck, lint and build all pass.
2. **Light:** screenshots of all three cards at rest and hovered, at 1920, 1440, 1024 and 768 px and on phones, showing no hero light over any card's content.
3. **Frame:** `worlds-frame.mjs` passes, with 0 px past any edge at every width. `worlds-edges.mjs` still passes at the new camera extremes.
4. **Stop control:**
   - A video per card of: roaming, pressing Stop, the walk or flight to centre, everything still, Play, roaming again.
   - The same under reduced motion.
   - A reload while stopped: the first paint and the live canvas are identical and nothing moves.
   - A profiler trace while stopped: no rAF and no timers from the creatures or the hero.
5. **Accessibility:**
   - `web-design-guidelines` on the changed files.
   - The button's name, role, focus and keyboard operation.
   - The 2.2.2 audit list in 06, covering every self-starting motion and how it stops.
6. **Parity and motion:** re-run `worlds-parity.mjs` and `review-animations` on everything changed. Nothing moves faster than the prototypes at `?fixed`; the camera follow is no exception.
7. **Impeccable:** `/impeccable critique`, `audit` and `polish` on the hero. The critique checks specifically that:
   - the cards read clearly with the light behind them
   - the stop control belongs to the hero
   - Labs reads as clearly as Studio and Robotics
8. **Performance:** the budgets of 06 section 9, from the production build.
9. **Finish:** Impeccable's finish review updates `DESIGN.md`.

**Report:**

- before and after screenshot paths
- the frame-test numbers per creature and width
- which light option you shipped and why
- the stop-control videos
- each gate's result, with its numbers
- every value you changed

Keep it short.
