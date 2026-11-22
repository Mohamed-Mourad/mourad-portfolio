# Morad creatures

Living specimens, one per arm, drawn in the same vertical striation lines as the MORAD wordmark. This folder holds standalone prototypes. Once the engine settles, it moves into `packages/creatures` and the creatures go into the arm cards' `data-creature-slot`.

| Arm | Creature | Status |
| --- | --- | --- |
| Studio | Butterfly (`butterfly/index.html`) | Prototype 3 (3D, calm flight, side view at rest) |
| Robotics | Spider (`spider/index.html`) | Prototype 2 (feet on threads, weight, gait-limited turning) |
| Labs | Octopus: curious and tool-using, each arm moving semi-independently | Planned |

Open either `index.html` directly in a browser. It has no build step. Fonts load from Google Fonts in the prototype only; the app self-hosts them.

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

## The spider's behavior (from real garden orb-weavers, *Argiope*)

The web hangs across a concrete structural bay (two columns, a beam, a slab), drawn like a construction sheet: grid bubbles A and B, a 4 050 span, a 2 850 floor-to-beam height, level markers. On the drawing, 1 unit is 1.5 m. The cursor is a touch on the silk.

| Behavior | Trigger | What happens |
| --- | --- | --- |
| Resting | Nothing touching the web | Head down at the hub, legs paired in an X over the zigzag stabilimentum. When idle it sleeps, then every 5–9 s tugs a radius so the web shimmers |
| Listening | Brushing across the silk | Threads near the stroke ring (a 3D mass-spring sim of ~500 nodes) and glow yellow while they move. The spider turns toward the touch and lifts its front legs |
| Investigating | Keep plucking (accumulated vibration) | Walks out along the nearest radius, taps the spot with its front legs, walks back |
| Wary | Cursor close to the spider, moving slowly | Legs pull in, body presses to the web |
| Repair | A stroke faster than 1 800 px/s snaps the capture spiral or stabilimentum it crosses | After 2.2 s it walks out and re-spins each broken piece, laying the new silk behind it |
| Rebuild | More than 12 pieces broken | Takes the remaining spiral down, then spins the whole capture spiral from the outside in (about 20 s, with a % readout), then the stabilimentum |
| Web-flexing | Tap the spider | The garden spider's defensive display: it pumps the web through its legs at about 2.2 Hz for 1.9 s and the whole web shakes |
| Dragline drop | Tap again within 2.5 s | Drops on a silk line, bounces, hangs 4 s with a slow sway, climbs back |
| Reduced motion | `prefers-reduced-motion: reduce` | Static web and spider; nothing breaks or shakes; labels still appear |

Radii, frame and hub never break: they're the strong frame silk, and only the sticky capture spiral tears, as in a real web. That also keeps the rebuild short.

## How the spider is built (prototype 2)

1. **Web:** generated from a hub, an irregular 7-sided frame moored to the structure, 30 radii, a 3-ring hub mesh, a continuous capture spiral (about 9 turns, denser below the hub as in real orb webs) and two stabilimentum zigzags. Every crossing is a node.
2. **Physics:** each node carries a 3D displacement on springs along its live threads, plus weak restoring and damping, sub-stepped at 240 Hz. Strokes kick nodes within 16 px; fast strokes cut the threads they cross (screen-space segment intersection).
3. **Spider:** two ellipsoids plus spinnerets, engraved in the striation lines. The abdomen carries stylised chevron bands, like hazard tape, in the Robotics yellow. Legs have three drawn segments (femur, tibia, metatarsus dropping onto the thread), with knees solved by IK and arched up and outward; they're drawn as ink lines with yellow knees and bands, clipped behind the abdomen.
   - **Feet hold silk.** Every foot is attached to a point on a live thread (nearest radius, spiral, hub, stabilimentum or frame strand) and rides it, so the legs move when the web rings. If its thread snaps, the foot re-plants.
   - **Weight.** Planted feet pull their threads toward the spider and down, so the web sags under it; the body follows the threads under its feet through a soft spring, so it sways with the web. Each footfall sends a small ripple.
   - **Gait-limited turning and walking.** Two alternating groups of four legs. Turning and walking speed are throttled by how far the feet lag their targets, so the spider pivots at the hub in small steps and never stretches or crosses its legs.
   - **Web-flexing** pumps the threads through its planted feet, not by moving the hub directly.
4. **Plans:** walking is a queue of straight walks along radii and threads, with carry-over so short segments don't cost a frame each; a laying walk grows its thread behind the spider.
5. **Rendering:** the same two-pass striation renderer as the butterfly (WebGL2 mask with depth, then vertical hairlines with a mip-chain bloom), with a bronze-to-yellow ramp. Silk, drafting, legs, labels and readouts are on a 2D overlay; the silk behind the body is cleared from the overlay.

Measured on software GL: about 1.4–2.5 ms per frame (JavaScript plus GL submit), no console errors, and it sleeps when settled.

## Next

- [ ] Profile on a real mid-range Android phone and an iPhone (card size and full stage).
- [ ] Extract the engine into `packages/creatures`: math, `Spring`, renderer passes, and a `Specimen` host with sleep and visibility handling. Use a creature definition format covering the rig, pattern painter, behavior state machine and annotations.
- [ ] Put the butterfly in the Studio card slot. Hovering the card is the sun.
- [ ] Octopus for Labs, on the same engine.
- [ ] Spider: put it in the Robotics card slot; consider a first-visit build animation.
- [ ] Write the `morad-creature` Claude skill against the definition format, plus a Labs log entry.
