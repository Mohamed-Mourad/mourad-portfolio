# The creatures: root causes and the redo

Status: **approved by the founder** (23 Nov 2026), with the decisions in section 7. Nothing in it is built yet. It follows the founder's review of the shipped worlds (prompt 05):

> The butterfly moves through the flowers as if they were not there, the octopus's body moves through the jar, and interactivity with the cursor is very limited. These are not things we accept if Mourad is to read as a top-tier software company.

The goal of the redo is a single sentence a visitor should feel within ten seconds of touching a card: **these people are the best at this.** Every decision below is judged against that sentence.

## 1. Verdict

These faults are not polish bugs. They come from how the creatures were built: **there is no physical world**, only three animations, each with private special cases. That came from three decisions taken at the start, and the process then protected those decisions instead of testing them.

The framework (hand-rolled WebGL2, single-file prototypes, no engine) is part of the cause, but not the main one. Moving the same design to three.js would leave the same flaws, because three.js has no physics either. The redo has to change three things together:

- the **architecture**: one physical world that everything moves in
- the **interaction model**: the cursor as a physical presence, not a trigger
- the **process**: invariants and real-device review instead of parity with the prototypes

## 2. What is wrong, and why

| What the founder saw | Root cause | Evidence in the code |
| --- | --- | --- |
| The butterfly flies through flowers, stems and grass | Flight is a point that steers toward waypoints, with sine-wave drift on top. Nothing it flies past exists to the simulation, and its wings, at 2 units of span, are never tested against anything | `packages/creatures/src/butterfly/sim.ts`, `updateFlight` (about lines 371–425): seek toward the target plus drift; no obstacle query anywhere in the file |
| The octopus's body goes through the jar | The body is a point. Its big moves (going home, jetting, the pounce, coming out) are scripted paths that switch collision off (`kin = true`). The squeeze through the jar's mouth is done in the vertex shader: the picture is pinched, the simulation knows nothing about it | `octopus/octopus.ts`: `kin = true` at about lines 506 and 615, then `if (!kin)` gates the collisions at about 678. `octopus/renderer.ts` lines 25–26: "soft body in a hard jar", done in the shader |
| Arms and legs mostly behave; bodies don't | Collision was added piece by piece where a fault was noticed: arm points against ellipsoid rocks and the jar wall, the spider's arm against capsules. The bodies, and anything moved by script, were never in it | Per-creature `pushRocks`, `jarLocal` and capsule code; no shared collision API |
| Very limited interaction | The cursor is a trigger, not a presence. It means one thing per creature (a sun, a laser, a lantern), and responses sit behind thresholds and cooldowns. Nothing in the world responds to the pointer physically: no grass bends, no water moves, no object can be pushed | Octopus: curiosity needs the light within 1.7 units and slower than 900 px/s, a touch needs 0.55 s of stillness, and it is bored after 11 s (`octopus.ts` about line 490). Butterfly: 1.2 s still before it comes to your finger, 0.6 s held over a flower. Engine: a 140 ms hold before any response, and no presses in a card (`engine/host.ts` about line 357) |
| (Not raised yet, same cause) Small, flat-looking creatures | Creatures are built from spheres, tubes and painted textures in a 240 px band. There is no asset pipeline: no sculpted models, no skinning, no authored materials | `anatomy.ts`, sphere and tube meshes throughout |

### The three decisions behind them

1. **The prototypes set the technology.** They were written as single HTML files with raw WebGL2, so that they could be judged quickly. Prompt 03 then said "raw WebGL2 as in the prototypes, no three.js", which overrode the stack in `CLAUDE.md` and `PRODUCT.md` (React Three Fiber and drei for WebGL). From then on, every capability a real engine gives you was improvised per creature: assets, skinning, instancing, a physics or collision world, debug views, GPU compute. When something was improvised under pressure, the shortcut won: a scripted path, a shader fake, a clamp.
2. **Motion was authored, not simulated.** Each behaviour picks a goal and moves the body toward it with a spring, a path or a tween. A physical world would make the body's motion the result of forces and constraints. Authored motion has no idea what is in the way, so every collision has to be retro-fitted, and every new behaviour (stop to centre, frame follow, text winks) adds another place where it can be skipped.
3. **The review measured the wrong things.**
   - Prompts 03–05 made parity with the prototypes a gate. That copied the prototypes' flaws faithfully and turned them into spec.
   - The automated gates check edge coverage, text cover, flashes and budgets: thousands of configurations. Not one checks that two solid things never overlap.
   - The prototypes themselves were built and judged on a software renderer at about 4 frames a second, from screenshots. Nobody felt them at 60 or 120 Hz until the founder did. Interaction quality cannot be judged from stills.

   That last point is on the prototype author (Claude, in the cloud workspace), and it changes in the redo: everything is built and reviewed where it can be seen moving.

### What is fine and should stay

- **The engraving.** Tone mapped to line width in the MOURAD striation lines, accent ramps from the tokens. It is the brand's signature and it carries over. The renderer changes; the look does not.
- **The behaviour research:** octopus gardens, crab hunts and camouflage; basking and feeding; the spider's supply line. The ideas are good; the bodies that perform them are what fails.
- **The host policies:** running only on screen, the stop control (WCAG 2.2.2), stills first, reduced motion, budgets and the review scripts. Their infrastructure is reusable.

## 3. Was it the framework?

Partly, in this order:

| Question | Answer |
| --- | --- |
| Can raw WebGL2 do this? | Yes. Nothing here is beyond it. |
| Did raw WebGL2 make it more likely? | Yes. With no engine, every hard thing (collision, assets, animation, tools) was hand-built per creature, and the expedient version shipped. |
| Would three.js alone fix it? | No. three.js has no physics, no collision and no behaviour. Interpenetration and shallow interaction would come straight across. |
| What would fix it? | A shared physical simulation that owns all motion, a renderer with a real asset pipeline, an interaction model built on physics, and tests that make overlaps impossible to ship. |

## 4. The redo: non-negotiables

1. **One world, one solver.** Every creature, prop, plant and fluid lives in one simulation per card. Nothing moves except through it: no scripted paths, tweens or shader fakes that bypass contact. Behaviours set intentions (where to go, what to grab); bodies get there through forces and constraints.
2. **Everything solid has a collider, and the creature's whole body is in the world.** That means wings, legs, arm tubes, the mantle, petals and stems. A flower that is touched bends; a body that squeezes really deforms and keeps its volume.
3. **The cursor is a physical presence.** It is a body or a field in the world: it moves air and water, bends grass, casts light, and can be bumped, followed, avoided or grabbed. **Every pointer movement produces a visible physical response in the same frame**, before any behaviour decides anything.
4. **Creatures perceive continuously.** No on/off thresholds or boredom timers deciding whether they notice you. Attention is a continuous value fed by what they can see, feel and smell (light, currents, vibration). Responses blend: a glance, a lean, a step toward, a retreat.
5. **Real assets.** Each creature is modelled, skinned and textured properly (Blender, exported as glTF with meshopt and KTX2), then driven procedurally by the simulation: IK, secondary motion, muscle and skin shading. Spheres and tubes are for collision, not for what you see.
6. **Invariants are tests.** The simulation is deterministic and runs headless in Node. Every change is checked against thousands of seeded runs with scripted and adversarial cursors, and nothing may overlap anything.
7. **Judged moving, on real hardware.** Every review is 60 fps video from a real GPU (and 120 Hz where available), on a mid-range laptop and real phones. No decision is made from stills or a software renderer.
8. **Vertical slice first.** One creature reaches the bar before the others start. The slice proves the engine; the other two reuse it.

## 5. Architecture

```
packages/
  sim/        deterministic world: XPBD solver, SDF colliders, fields, perception, behaviour
  render/     three.js WebGPURenderer (WebGL2 fallback), TSL engraving pass, asset loading
  creatures/  each creature: rig, colliders, behaviour, materials, interactions (uses sim + render)
apps/mourad    cards and the stop control; mounts creatures as today
```

### `@mourad/sim`: the physical world

- **XPBD** (extended position-based dynamics) as the one solver:
  - **Octopus:** each arm a rod of particles with bending and twisting. The mantle is a soft body with a volume constraint, so it genuinely squeezes through the jar's mouth and bulges back. Suckers can stick to surfaces (adhesion constraints).
  - **Butterfly:** wings as stiff shells hinged to the thorax; legs as short chains with contact for landing. Flowers and grass as bendable stems with springy heads.
  - **Spider:** an articulated rigid robot (joint constraints with limits and motors). Legs are IK chains whose feet are placed by raycasts.
  - **Props:** shells, LEDs, the crab and the jar's contents as small rigid bodies.

  XPBD handles soft bodies, rods and contacts in one loop, is stable at a fixed step and runs fast enough on the CPU for these sizes.
- **Signed distance fields (SDF) for the static world** (seabed, rocks, jar, bench, branch, trunks). Every particle, every planned path and every camera check asks the same function. That function is the one collision API: if something isn't in the SDF or the solver, it doesn't exist, and the tests prove nothing is missing.
- **Fields** shared by all three worlds:
  - a 2D GPU fluid (stable fluids) for water and air: the cursor stirs it; ink, marine snow, pollen, dust and the butterfly's lift ride on it
  - a light field: what is lit, for perception and for rendering
- **Locomotion and planning:**
  - The butterfly plans flight with a short-horizon search over the SDF (paths keep a margin from petals and stems). It flies by applying wing forces, not by steering a point.
  - The octopus crawls by sticking and pulling with its arms, and swims by mantle pulses that set water in motion.
  - The spider places its feet by search over the bench.
- **Perception and behaviour:**
  - Utility AI over continuous needs (curiosity, fear, hunger, comfort, fatigue).
  - Senses read the fields: light, currents, vibration, distance.
  - Memory: it remembers where you were and what you did.
  - Behaviours emit intentions to the solver, never positions.
- **Fixed 120 Hz step, deterministic.** It runs in a **Web Worker** in the page, and in Node for tests.

**On a physics library:** Rapier (WASM, about 500 KB compressed) is excellent for rigid bodies, but the hard problems here are soft bodies, rods and contact-rich characters, which it does not solve. A focused XPBD core written for these creatures should be a few tens of KB. Bring Rapier in only if the props outgrow the core.

### `@mourad/render`: the renderer

- **three.js with `WebGPURenderer`**, which falls back to WebGL2 automatically, and the TSL node system. WebGPU now ships in Chrome, Edge, Firefox and Safari 26, so this is a production path, not an experiment.
- **The engraving becomes a post-process pass in TSL:**
  - Lit scene, then a tone, ramp and coverage buffer, then the striation lines and bloom, as today.
  - Real PBR-lit materials feed it: wet skin, glaze, glass, chitin, iridescent scales. The lines get better with better light.
- **GPU work in compute:** grass and stems as instanced blades (wind from the fluid), particles (marine snow, ink, pollen, sparks), fluid advection.
- **Assets:**
  - Blender (the Blender MCP is connected on the founder's machine) for the creatures and hero props.
  - glTF export with meshopt geometry and KTX2 textures.
  - Skinned meshes driven by the simulation's skeleton.
- **Rendering off the main thread:** `OffscreenCanvas` in the same worker as the simulation where the browser supports it, falling back to the main thread elsewhere. This is what keeps the main-thread budget honest with richer worlds.
- **React Three Fiber** only at the app edge, for mounting, as `CLAUDE.md` intends. The creature itself stays imperative inside the worker.

### `@mourad/creatures`: the creatures

Each creature is one definition:

- the rig and its colliders
- materials and the engraving ramp
- behaviour (needs, senses, intentions)
- interaction handlers
- a centre pose, for the still and the stop control

The host contract (stills, stop control, visibility, reduced motion, text governor) carries over from 06.

## 6. Interaction: what "the best" feels like

The cursor is felt everywhere and continuously, then the creature responds on top.

| | The pointer, physically (every frame) | The creature, by perception (continuous) | Direct play (where a click is allowed) |
| --- | --- | --- | --- |
| **Octopus** (deep sea) | A lantern that also stirs the water: marine snow swirls in your wake, ink and sand drift with it, the crab's antennae and the tube worms sway, the octopus's arm tips trail in the current | It tracks the light with its pupils, turns its body, shifts colour; it reaches, tastes the light with a sucker, follows slow movement, flinches from fast. It learns: repeated gentleness makes it bolder; a startle makes it wary for a while | Drag a shell and drop it; it is a real body that tumbles and settles, and it takes it from your cursor. Grab an arm tip and it pulls back with real tension, then lets go |
| **Butterfly** (clearing) | The sun, and a breeze: grass and petals bend away from a moving cursor, pollen lifts, the butterfly is buffeted by real air | Basks toward the light, closes in shade, follows a slow hand, avoids a fast one. Lands only where it can physically land (petal, leaf, fingertip), and its legs grip | Hold still and it lands on the cursor, and its weight sits there. Move gently and it rides along; flick and it takes off with a real push off its legs |
| **Spider** (lab) | A laser dot that lights the bench, plus a magnet-like pull on loose parts (LEDs roll toward it, the arm's cable sways) | It chases with real footwork and loses grip on a sharp turn; it scans what you point at; it avoids your sweep with a hop | Drag a component; it collides, falls and bounces. The arm and the spider fetch it, plan around each other, and put it back |

- **The card stays one link** (05, 06): a click navigates. Direct play needs either a gesture that is not a click, or a place that is not a link. That is the placement decision below.
- **Latency:** the physical response lands in the same frame. The creature's first visible reaction (eyes, a lean) comes within about 100 ms. The grid ripple still leads the larger moves.
- **Discoverability without instructions:** the world answers the first movement so obviously that a visitor tries a second.

## 7. Decisions (founder, 23 Nov 2026)

1. **Where the creatures live: cards as live windows into a world.**
   - The card is still the link to its arm, and a click navigates.
   - Inside the card's world, hover gives the full physical response. Pressing and holding, or dragging past a few pixels, plays instead of navigating: a drag never becomes a click.
   - Each arm site's hero continues the same world full-screen, with every direct-play interaction.
2. **Vertical slice: the butterfly.** Studio is the arm that can be sent to clients first, so its creature leads. The octopus and the spider follow on the same engine.
3. **Assets: in-house,** starting from the best open or paid models and scans, adapted in Blender for the simulation. No source is usable as it comes: each one needs significant lookdev to read in the engraving's lines. Sourcing, licences, the shortlist and the lookdev stage are in `08-creature-assets.md`.
4. **Budget:** up to 250 KB per creature (code, geometry and textures, compressed), loaded only after the hero is idle. The 200 KB of JS before WebGL and the LCP budget are unchanged.

## 8. Plan

Each phase ends with a gate. The next phase does not start until the gate passes.

| Phase | Work | Exit gate |
| --- | --- | --- |
| **0. Ground truth** | Freeze the current cards as the fallback (they ship until replaced). Set up real-GPU capture on the founder's machine: Playwright with hardware GL, 60 fps video, 120 Hz where available. Pick references and write the "feel" checklist. | A capture of today's cards at 60 fps, reviewed against the checklist; the founder agrees the bar |
| **1. Simulation core** | `@mourad/sim`: the XPBD solver, SDF world, fields, fixed step, worker host and the headless test runner. Debug views: colliders, SDF slices, contacts, fields, perception. | The invariant suite runs 10 000 seeded episodes in CI in minutes. Rods, soft bodies and contacts are stable at the 1/120 step |
| **2. Renderer** | `@mourad/render`: WebGPURenderer with WebGL2 fallback, the engraving as a TSL pass (pixel-matched to today's look on a test scene), glTF pipeline, compute particles and grass, the OffscreenCanvas worker. | The engraving matches today's on a reference scene. 60 fps on a mid-range laptop and a mid-range phone with a test scene of the slice's size |
| **3. Vertical slice: butterfly** | The asset from `08` (adapted in Blender: wing membranes, 4 walking legs plus reduced forelegs, segmented body, dorsal and ventral wing maps). Flowers, grass and the branch as bendable bodies; force-driven flight with SDF planning; landing with leg contact; a breeze from the fluid; perception and needs; direct play in the card (decision 1) and on the Studio hero. | Zero overlaps in the invariant suite. Founder review of 60 fps video and the live build on real devices: "this is the best I've seen". Then the Studio card and studio.mourad.com ship with it |
| **4. Octopus** | Model and rig it. Soft mantle with volume, rod arms with suckers, the jar as SDF with a real squeeze, the seabed, a fluid-driven lantern, gardening and the crab. | Same gates |
| **5. Spider** | Hard-surface robot model; articulated rigid body; foot placement; the arm with motion planning around the spider; parts as rigid bodies. | Same gates |
| **6. Integration** | Cards (per decision 1), arm-site heroes, stills from the centre pose, stop control, text governor, reduced motion, accessibility. Budgets measured. | 06's gates, plus the invariant and feel gates, from the production build |

### The gates, from now on

- **Invariants (automated, every commit):**
  - No two colliders overlap by more than 0.5 mm at world scale, in any frame of any seeded episode.
  - No creature leaves its frame.
  - No pose is reached by teleport.
  - Volume stays within 3%.
  - Joint limits hold.
  - Episodes include scripted play and adversarial cursors: random, pathological speeds, holding at every surface.
- **Feel (human, every phase):** 60 fps video on real hardware, reviewed against the checklist by the founder or a senior reviewer. The checklist:
  - response within one frame
  - weight and follow-through
  - no floatiness
  - no repetition within a minute
  - every interaction discoverable without instructions
- **Comparison:** side-by-side against the chosen references. If ours isn't clearly better, the phase isn't done.
- **Parity with the prototypes is no longer a gate.** The prototypes are retired as spec; this document and the slice are the spec.

## 9. Risks

| Risk | Mitigation |
| --- | --- |
| A soft-body octopus is costly on phones | Worker plus WebGPU compute; arms at lower resolution away from the cursor; stills on low-end devices (capability tiers measured in phase 2) |
| Asset quality depends on modelling skill | Decision 3; reference boards before modelling; the engraving is forgiving of texture detail but not of silhouette |
| WebGPU differences between browsers | three.js's WebGL2 fallback, tested on every engine in phase 2 |
| Scope: three worlds of this depth | Vertical slice first; each creature is a release; today's cards stay live until replaced |
| Determinism across machines | A fixed step, and no engine-dependent maths in the solver core (`Math.sin`, `Math.exp` and friends can differ slightly between JS engines; the core uses its own approximations). Tests run the same code in Node as the worker runs in the page |

## 10. What happens next

If the founder agrees with the direction:

1. Answer the four decisions in section 7.
2. Prompt 06 covers phases 0–2: ground truth, simulation core and renderer, built in the repo by Claude Code and reviewed from real-GPU video. The sim core is built for the butterfly's needs first (shells, rods, contacts, air), with soft bodies after.
3. In parallel: the butterfly asset (`08`).
4. Phase 3 (the butterfly) follows only after phase 2's gate.
