# Morad creatures

Living specimens, one per arm, drawn in the same vertical striation lines as the MORAD wordmark. This folder holds standalone prototypes. Once the engine settles, it moves into `packages/creatures` and the creatures go into the arm cards' `data-creature-slot`.

| Arm | Creature | Status |
| --- | --- | --- |
| Studio | Butterfly (`butterfly/index.html`) | Prototype 3 (3D, calm flight, side view at rest) |
| Robotics | Spider: builds a web that becomes the room's wireframe | Planned |
| Labs | Octopus: curious and tool-using, each arm moving semi-independently | Planned |

Open `butterfly/index.html` directly in a browser. It has no build step. Fonts load from Google Fonts in the prototype only; the app self-hosts them.

## Clean-room rules

- Draw no reference from other illustration libraries: no code, no tracing, no screenshots used as references. In particular, illos.dev's license forbids its buyers from building a competing library, so nobody on this project buys or reads its toolkit.
- Base anatomy and behavior on real animals: field footage, entomology references, and public-domain plates (for example Ernst Haeckel, *Kunstformen der Natur*, 1904).

## The butterfly's behavior (from real butterflies)

The cursor is the sun. On touch, a tap brings the sun for 3.5 s.

| Behavior | Trigger | What happens |
| --- | --- | --- |
| Resting | No light | Shown side-on: the camera orbits down to 14° elevation and the forewings sweep back over the hindwings, so you see the folded silhouette and the soft wine-to-coral underside with its ringed eyespot. When idle it sleeps, then wakes every 4–8 s to open its wings briefly |
| Warming, then basking | Cursor present | The camera rises over it to a 56° top view while the wings spread flat, with a slow 3.4 s pumping rhythm. The body turns its back to the light (up to ±40°) |
| Cooling | Simulated body temperature above 35.5 °C | Wings half-close to about 41–46°, and reopen below 33.5 °C |
| Wary | Cursor within 0.6 half-spans, moving slowly | Wings half-close to 32° open, antennae spread |
| Alert | A fast stroke passes within 1.4 half-spans | Wings clap shut, hold 0.45 s, then resume |
| Flee | A stroke faster than 650 px/s passes within 0.8 half-spans of the body | Takes off away from you, loops, circles back to look at you, and lands on its own perch |
| Investigate | Cursor held still for 4.5 s at a distance | Flies over to inspect it, then returns to its perch. 14 s cooldown |
| Warning display | Tap the butterfly | Peacock-butterfly deimatic flicks with the eyespots flashing. Tapping again within 2.5 s makes it take off |
| Anatomy | Cursor near a part (while perched) | The plate labels itself: apex, costa, discal cell, ocellus, tail, tornus, thorax, abdomen |
| Reduced motion | `prefers-reduced-motion: reduce` | A still specimen at 64° open that changes only its lighting state. No flight, no parallax |

Flight is deliberately calm: about 2.2 Hz deep beats in runs of 2–4, then 0.7–1.5 s glides on still, slightly raised wings (sinking gently), drifting at 0.62 units/s. It eases onto the perch at 1.5 Hz and folds its wings slowly. The hindwing lags the forewing by 0.55 rad (about 32°), with chordwise twist reversing at each stroke and spanwise bend proportional to angular speed. When perched, the hindwings follow the forewings on a softer spring, so the two pairs separate during every move.

## How it's built (prototype 3)

1. **3D rig:** a slim, stylised body (three soft ellipsoids, no segment banding). Each wing is a 30 × 30 grid in (u, v), hinged about the body axis. Elevation θ(u) = θ + bend·u², with twist added along the chord. Analytic normals let the shader choose the upper side or underside per pixel.
2. **Pattern textures:** two 512² textures painted once at load. R holds the upper-side tone, G the scale colour (1.0 marks the eyespot), B the underside tone (bark-like and cryptic), A the coverage.
3. **Mask pass (WebGL2, CSS resolution, with depth):** a faint plate, then a planar ground shadow cast from the sun's direction, then lit wings and body. The pass uses Lambert lighting, a broad sheen, and sparse per-scale glints. The iridescence position comes from the base tone plus the grazing angle (1 − n·v) plus the sheen.
4. **Striation pass:** vertical hairlines whose width follows tone. Colour comes from a wine-to-coral-to-gold ramp. A soft bloom is sampled from the mask's mip chain.
5. **Camera:** a perspective camera that orbits between a 56° top view (basking, flight) and a 14° side view (resting) on a slow spring, plus ±7° and ±4° cursor parallax.
6. **Drafting overlay (2D):** hairline legs and clubbed antennae, hidden wherever a wing or the body is in front (ray tests against the wing planes and body ellipsoids, sampled along each limb), the sun glyph, an altitude drop-line labelled ALT during flight, crop marks, anatomy callouts that stack without colliding, the caption and live readouts (state, fore and hind opening, body temperature or flap rate).
7. **Cost:** rendering runs only while something moves. It sleeps at zero CPU when settled, and pauses when off-screen or in a background tab.

## Measured (headless Chrome, software GL)

- JavaScript plus GL submit about 0.6–0.9 ms per frame on average and 4–5 ms at most. GPU time isn't measured on SwiftShader.
- No console errors. Idle: sleeps about 4 s after the light leaves, then a 3 s peek every 4–8 s. Reduced motion renders 4–5 frames per change, then stops. No overflow at 390 px.

## Next

- [ ] Profile on a real mid-range Android phone and an iPhone (card size and full stage).
- [ ] Extract the engine into `packages/creatures`: math, `Spring`, renderer passes, and a `Specimen` host with sleep and visibility handling. Use a creature definition format covering the rig, pattern painter, behavior state machine and annotations.
- [ ] Put the butterfly in the Studio card slot. Hovering the card is the sun.
- [ ] Spider for Robotics, then the octopus for Labs, on the same engine.
- [ ] Write the `morad-creature` Claude skill against the definition format, plus a Labs log entry.
