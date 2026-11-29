# Mourad creatures

Living specimens, one per arm, drawn in the same vertical striation lines as the MOURAD wordmark. This folder holds standalone prototypes. Once the engine settles, it moves into `packages/creatures` and the creatures go into the arm cards' `data-creature-slot`.

| Arm | Creature | Status |
| --- | --- | --- |
| Studio | Butterfly (`butterfly/index.html`) | Prototype 3 (3D, calm flight, side view at rest) |
| Robotics | Spider (`spider/index.html`) | Prototype 3 (solid engraved legs, cursor light, feet on threads, weight) |
| Labs | Octopus (`octopus/index.html`) | Prototype 5 (swims in jellyfish-like pulses; free-flowing simulated arms; shadows, three-point lighting, wet skin, blinking eyes) |

Open either `index.html` directly in a browser. It has no build step. Fonts load from Google Fonts in the prototype only; the app self-hosts them.

**Prototype set 2, the worlds (22 Nov 2026):** `worlds/` holds the founder-approved second set: each creature in its own world (a forest clearing, a robotics workbench, the deep seabed), roaming on its own, with more cursor interactions. They are the spec for `prompts/04-creature-worlds-in-cards.md`; see `worlds/README.md`.

**The creatures now live in `packages/creatures`** (TypeScript, raw WebGL2, `mountCreature()`), ported from these prototypes and running in the mourad.com arm cards; see `docs/design/mourad-com/05-creatures-in-cards.md`. These pages stay as the reference: the package's parity harness (`pnpm --filter @mourad/creatures dev`) shows each one beside its port. All three accept `?fixed` (one 1/60 s step per drawn frame) for judging timing on slow renderers.

**The worlds (`worlds/`, prototype set 2) are ported too:** `packages/creatures` now runs the world prototypes in the arm cards (see `docs/design/mourad-com/06-creature-worlds.md`); the parity harness compares the port with `worlds/` (`?set=1` opens this first set, kept as history). Both sets stay here.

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

## How the spider is built (prototype 3)

1. **Web:** generated from a hub, an irregular 7-sided frame moored to the structure, 30 radii, a 3-ring hub mesh, a continuous capture spiral (about 9 turns, denser below the hub as in real orb webs) and two stabilimentum zigzags. Every crossing is a node.
2. **Physics:** each node carries a 3D displacement on springs along its live threads, plus weak restoring and damping, sub-stepped at 240 Hz. Strokes kick nodes within 16 px; fast strokes cut the threads they cross (screen-space segment intersection).
3. **Spider:** two ellipsoids plus spinnerets, engraved in the striation lines. The abdomen carries stylised chevron bands, like hazard tape, in the Robotics yellow. Carapace, head, jaws, palps and legs are all solid geometry engraved in the same striation lines, so the whole animal is one material. Each leg is three lit spindles (femur, tibia, and a metatarsus dropping onto the thread) with a yellow band at each far joint; knees are solved by IK and arch up and outward on their own side. The cursor is a lamp: highlights move across the body and legs as you move.
   - **Feet hold silk.** Every foot is attached to a point on a live thread (nearest radius, spiral, hub, stabilimentum or frame strand) and rides it, so the legs move when the web rings. If its thread snaps, the foot re-plants.
   - **Weight.** Planted feet pull their threads toward the spider and down, so the web sags under it; the body follows the threads under its feet through a soft spring, so it sways with the web. Each footfall sends a small ripple.
   - **Gait-limited turning and walking.** Two alternating groups of four legs. Turning and walking speed are throttled by how far the feet lag their targets, so the spider pivots at the hub in small steps and never stretches or crosses its legs.
   - **Web-flexing** pumps the threads through its planted feet, not by moving the hub directly.
4. **Plans:** walking is a queue of straight walks along radii and threads, with carry-over so short segments don't cost a frame each; a laying walk grows its thread behind the spider.
5. **Setting-out layer:** come close and each foot gets a survey mark (L1–L4, R1–R4) where it grips the silk, and a plumb line drops from the body's centre of gravity to the slab with its level.
6. **Rendering:** the same two-pass striation renderer as the butterfly (WebGL2 mask with depth, then vertical hairlines with a mip-chain bloom), with a bronze-to-yellow ramp. The engraving is opaque over the page colour, and the silk is drawn on a canvas beneath it, so the body, legs and columns properly hide the threads behind them. Drafting, labels and readouts are on a canvas above.

Measured on software GL: about 1.4–2.5 ms per frame (JavaScript plus GL submit), no console errors, and it sleeps when settled.

## The octopus's behavior (from real octopuses)

The octopus lives in a lab tank drawn as apparatus, at the mouth of a glass jar lying on its side, its den. The cursor is a fingertip on the front glass.

| Behavior | Trigger | What happens |
| --- | --- | --- |
| Entrance | Page load | It starts squeezed in the jar, then swims out to its den |
| Resting | Nothing happening | Never fully still: it breathes (mantle and siphon), arm tips slowly coil and uncoil, and every few seconds one arm goes out to feel around the sand or rocks |
| Curious | Fingertip on the glass | It leaves home and swims over in pulses, arms flaring and trailing, and hovers behind the glass facing you. Its horizontal slit pupils (held level, as real ones are) follow you; the skin mottles and dark "passing cloud" bands ripple across it |
| Touching | Fingertip held still near it (or a tap on touch screens) | The nearest free arm reaches up and presses its suckers to the glass where you are, leaving sucker prints; move slowly and it follows |
| Fetching and collecting | Tap the water near the top | A hex nut sinks, tumbling. It swims within reach, picks the nut up with an arm, carries it home and places it in a ring outside the den. A collection counter keeps score, as octopus "gardens" do |
| Display | Tap it | Flashes pale, then dark, arms pulled in |
| Escape | A fast swipe across it, or tapping twice | Blanches, jets backwards into the jar with arms streaming behind and sand blasting off the floor, squeezes in with its arms at the mouth, then swims home. (Ink was tried and dropped: it read as a smudge, and real octopuses often escape without it) |
| Reduced motion | `prefers-reduced-motion: reduce` | Poses change without animation; dropped nuts go straight into the collection; no entrance, jetting or blinking |

## How the octopus is built (prototype 5)

1. **It swims like a jellyfish:** the body is a physical object in water (position, velocity, drag, a soft pull toward where it wants to be). It travels in pulses: the mantle contracts, a thrust impulse pushes it forward and the arms sweep closed, then they flare open again like an umbrella while it glides. Strokes are big when it has far to go and become soft breaths while it hovers. When it moves fast it turns mantle-first, as real octopuses do when jetting, and the arms stream behind.
2. **Arms that flow (free chains, not drawn shapes):** each arm is a 30-point Verlet chain under water drag and slight weight. Each segment is only nudged toward a direction for the current pose: firmly at the root, almost not at all at the tip. Everything else comes from the body's motion, so tips lag, trail and swing through. Waves ripple from base to tip. A reaching arm's tip is drawn to its target (a nut, a spot on the glass). The sand, the head, neck and mantle, the glass and other arms all push back, so arms slide past each other instead of passing through.
   - **Calm, frame-rate-independent timing:** every pull on the arms is a rate per second (not a fraction per frame), so motion is the same at 30, 60 or 120 Hz. Strokes come every 2.4 s while travelling and 3.4 s while hovering; ripples move at under 1 rad/s; a reaching tip takes about half a second to arrive. Only the escape jet is fast, on purpose (0.9 s). Test with `?fixed` (one 60 Hz step per rendered frame) to judge true speed on slow renderers.
   - **Poses (directions, not positions):** at home, arms leave the crown downward, then run out along the sand with coils that slowly tighten and relax, each arm differently; swimming, an open umbrella blended toward a closed stroke; jetting, all arms trail; in the den, arms spill out of the jar mouth onto the sand.
3. **Where it goes:** home at the den by default. When your fingertip is on the glass it swims over and hovers behind it, facing you (lower in the mourad.com card so it stays in frame). It swims to dropped nuts, carries them home and places them. Startled, it jets into the jar, squeezes in with its mantle inside and its arms at the mouth, then swims out again; the jar's near wall is drawn over it while it is inside.
4. **Geometry:** arms are dynamic tube meshes (8 × 30 rings × 12 sides) rebuilt each frame, thick at the root and tapering fast, flattened on the sucker side, with the sucker side carried along each arm by parallel transport (no twisting); a membrane (the interbrachial web) joins neighbouring arm roots; head, neck and mantle are three blended ellipsoids, the eyes have ridges above them, and the siphon pulses with breathing; the nuts are hex prisms.
5. **Skin:** a pale animal whose blue lives in its patterns: a loose reticulated net of grooves, large colour patches, fine chromatophore speckle and passing-cloud bands, driven by mottle, dark, pale and cloud levels that the behaviour sets. Papillae, the net and the suckers are bump-mapped (screen-space derivatives) so the light catches real relief. Suckers are two rows of rings on each arm's underside. Eyes carry a lidded iris and a level slit pupil aimed at your fingertip.
6. **Lighting (the AAA pass):** a shadow-mapped aquarium key light from above (1024² depth pass, 5×5 PCF, wider on the sand so contact shadows pool under the animal), the cursor as a soft fill, and a cool rim light from behind that outlines the silhouette. Skin uses wrap lighting so light bleeds into the flesh, plus sharp wet highlights over a soft sheen. Because the engraving turns brightness into line width, better light is better engraving.
   - **Anatomy:** a pear-shaped mantle (vertex shaping), arms flattened on the sucker side, fine ring wrinkles along the arms.
   - **Eyes:** wet highlights, a level pupil that narrows when you are close and widens when it is alarmed, and a blink every 3–8 s.
   - **Finer engraving:** 2.6 px line spacing on the stage (2.4 in the card).
7. **Water:** caustics (two drifting noise fields) play over the sand, rocks and the animal's upper surfaces; soft light shafts fall from the surface; motes drift through the water.
8. **Rendering:** the shared two-pass striation renderer, with a deep-navy-to-Labs-blue ramp; glass, jar, water line and drafting are drawn as apparatus on canvases behind and in front of the engraving.

Measured on software GL: about 3–3.5 ms per frame on average (including the shadow pass and the arm simulation), about 10 ms at most; no console errors. Unlike the butterfly and spider it never sleeps while visible: it runs at full rate while something is happening and about 30 fps while it only breathes, and stops when off-screen or in a background tab. On mourad.com only the hovered card's creature should run at all.

## Next

- [ ] Profile on a real mid-range Android phone and an iPhone (card size and full stage).
- [ ] Extract the engine into `packages/creatures`: math, `Spring`, renderer passes, and a `Specimen` host with sleep and visibility handling. Use a creature definition format covering the rig, pattern painter, behavior state machine and annotations.
- [ ] Put the butterfly in the Studio card slot. Hovering the card is the sun.
- [ ] Octopus: put it in the Labs card slot; tune the arm ripple and reach speed on a real screen.
- [ ] Spider: put it in the Robotics card slot; consider a first-visit build animation.
- [ ] Write the `mourad-creature` Claude skill against the definition format, plus a Labs log entry.
