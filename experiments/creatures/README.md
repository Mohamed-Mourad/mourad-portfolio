# Morad creatures

Living specimens, one per arm, drawn in the same vertical striation lines as the MORAD wordmark. This folder holds standalone prototypes. Once the engine settles, it moves into `packages/creatures` and the creatures go into the arm cards' `data-creature-slot`.

| Arm | Creature | Status |
| --- | --- | --- |
| Studio | Butterfly (`butterfly/index.html`) | Prototype |
| Robotics | Spider: builds a web that becomes the room's wireframe | Planned |
| Labs | Octopus: curious and tool-using, each arm moving semi-independently | Planned |

Open `butterfly/index.html` directly in a browser. It has no build step. Fonts load from Google Fonts in the prototype only; the app self-hosts them.

## Clean-room rules

- Draw no reference from other illustration libraries: no code, no tracing, no screenshots used as references. In particular, illos.dev's license forbids its buyers from building a competing library, so nobody on this project buys or reads its toolkit.
- Base anatomy and behavior on real animals: field footage, entomology references, and public-domain plates (for example Ernst Haeckel, *Kunstformen der Natur*, 1904).

## The butterfly's behavior (from real butterflies)

| Behavior | Trigger | What happens |
| --- | --- | --- |
| Resting | No light | Wings held closed. Every 4–7 s the wings open briefly to about 32°, then close |
| Warming, then basking | Cursor present (the cursor is the sun) | Wings spread flat (dorsal basking) with a slow pumping rhythm of about 3.4 s. The body turns its back to the light, up to ±34°. The wing on the sunny side opens about 5° wider |
| Cooling | Simulated body temperature above 35.5 °C | Wings half-close to about 40–46°, and reopen fully below 33.5 °C. Heat gain is 6 °C/s × light × openness, and heat loss is 0.35/s toward 22 °C ambient |
| Alert (startle) | Cursor moving faster than 1,700 px/s within about 1.15 × the half-span | Wings clap shut in about 80 ms, antennae spread, hold 0.45 s, then resume. 1.6 s cooldown |
| Warning display | Tap or click on the butterfly | Peacock-butterfly deimatic display: three quick flicks between 52° and 90° about 130 ms apart, with the eyespots flashing coral and fading over about 1.3 s |
| Reduced motion | `prefers-reduced-motion: reduce` | A still specimen: 62° at rest, 84° in light, no rotation or breathing. The display shows only the color flash |

The on-screen readouts (light bearing, wing angles, span as a percentage of full, simulated temperature) are live values from the simulation, and they're labeled as simulated.

## How it's built

1. **Rig:** wing outlines are closed Catmull-Rom splines in local units (u along the span, v along the body). Each wing is projected by `sin(φ)` across the body axis, which is how an opening wing foreshortens when seen from above.
2. **Motion:** the wing angles, heading, antennae and light presence all run on springs. The stiff display springs are sub-stepped at 240 Hz so they stay stable.
3. **Mask:** each frame, a 2D canvas at CSS-pixel resolution paints tone into R (line weight), accent into G, and light into B: gradients, veins, marginal bands, spots, an engraver's inner contour, and the eyespots.
4. **Striation renderer:** a WebGL2 fragment shader turns the mask into vertical hairlines. Tone sets each line's half-width (0.18 px up to 46% of the line spacing), anti-aliased. Line spacing is 3 CSS px, or 2.5 px in compact mode. A 2D-canvas fallback exists for devices without WebGL2.
5. **Drafting overlay:** a second 2D canvas draws the antennae, the sun glyph, crop marks, the live span dimension, the wing-angle callout, the caption and the readouts.
6. **Cost:** rendering runs only while something moves. When the butterfly is fully at rest it sleeps at zero CPU until input or the next idle peek. It pauses when off-screen or in a background tab.

## Measured (headless Chrome, software GL, 1280 × 900 at DPR 2)

- Mask drawing about 0.2 ms and overlay about 0.04 ms per frame (JavaScript).
- Shader plus texture upload about 7.7 ms per frame, but that's on **software** rendering (SwiftShader). A real GPU will be far lower. This still needs measuring on a mid-range phone before shipping, in both the full stage and the card size.
- No console errors. No horizontal overflow at 390 px. Reduced motion renders 2–3 frames, then stops.

## Next

- [ ] Profile on a real mid-range Android phone and an iPhone (card size and full stage).
- [ ] Extract the engine: `Spring`, `splinePath`, `LineRenderer`, and a `Specimen` host with sleep/visibility handling, into `packages/creatures`, with a creature definition format: anatomy, mask painter, behavior state machine, annotations.
- [ ] Put the butterfly in the Studio card slot. The card's hover is the sun, so hovering the card opens the wings.
- [ ] Spider for Robotics, then the octopus for Labs, on the same engine.
- [ ] Write the `morad-creature` Claude skill against the engine's definition format, plus a Labs log entry.
