# Prompt 06: creatures v2, the engine (phases 0–2)

How to run: open Claude Code at the repo root and paste everything below the line. Branch `feat/creatures-v2` from `feat/creature-polish`.

---

The founder rejected the quality of the shipped creatures: bodies pass through things, motion is scripted, and the cursor barely matters. `docs/design/mourad-com/07-creatures-redo.md` analyses why and plans the redo. Read it first, end to end, together with `08-creature-assets.md`. They are the spec for this prompt. **The prototypes in `experiments/creatures/` are no longer the spec, and parity with them is not a gate.**

This prompt builds the engine only: phases 0, 1 and 2 of 07. The first creature (the butterfly, phase 3) comes in a later prompt. Today's cards stay live and untouched until v2 replaces them.

## Non-negotiables (from 07 section 4)

1. **One world, one solver.** Nothing moves except through the simulation. No scripted paths, tweens, clamps, teleports or shader tricks that bypass contact. Behaviours produce intentions (go here, grab that); bodies get there through forces and constraints.
2. **Everything solid has a collider**, including thin things (wings, petals, stems, legs).
3. **The cursor is physical:** a body and a source in the fields. Every pointer movement produces a visible physical response in the same frame.
4. **Deterministic, tested invariants.** If a test can't prove two things never overlap, assume they do.
5. **Judged moving, on real hardware.** No decision from stills or a software renderer.

If any requirement below can only be met by breaking one of these, stop and tell me instead of working around it.

## Phase 0: ground truth

1. **Real-GPU capture.** Set up a capture path on this machine that produces true 60 fps video of a headed, GPU-accelerated browser (Chrome, plus Firefox and Safari where available).
   - Use a window capture (for example ffmpeg with `gdigrab` on Windows) driven by a Playwright script.
   - Prove the frame rate with an on-page frame-timing overlay that is recorded into the video. If 120 Hz is available, capture that too.
   - Software rendering (SwiftShader) is banned for any judgment of motion or quality. It may only run the headless invariant tests, which don't render.
2. **Today's baseline.** Capture the current three cards (roaming, hover and every interaction, stop) at 60 fps into `docs/design/mourad-com/screens/v1-baseline-*`. This is the "before".
3. **The feel checklist.** Write `docs/design/mourad-com/09-feel-checklist.md` from 07 sections 6 and 8: response within one frame, weight and follow-through, no floatiness, no repetition within a minute, every interaction discoverable. Each item needs a concrete way to judge it on video.
4. **References.** Propose five public sites or pieces with the best real-time interactive creatures, characters or physics on the web today. Capture each at 60 fps, and note what each does better than our v1. The founder picks the bar from these; ask me before phase 3.

## Phase 1: `packages/sim`

A new package, `@mourad/sim`: framework-free TypeScript with no dependencies. It runs identically in a Web Worker and in Node.

### Solver: XPBD at a fixed 1/120 s step

- **Particles and constraints:** distance, bending and twisting (rods), shells (stiff membranes with bending along chosen directions, for wings and petals), hinges and joints with limits and motors (articulated bodies), and contacts with friction.
  - Adhesion (sticking with a breaking force) is for landing feet and, later, suckers.
  - Volume (soft bodies) can wait for phase 4, but leave room for it.
- **Small rigid bodies**, for loose objects.
- **Collision:**
  - particle–SDF (world), particle–particle and segment–segment (rods and legs among themselves)
  - continuous collision for fast thin things, so nothing tunnels through a petal at flick speed
- **Sleeping and islands**, so idle bodies cost nothing.

### World: signed distance fields

- Analytic primitives and smooth unions for authored shapes.
- Baked SDF grids from meshes for scanned or modelled props, built offline by a script and loaded at runtime.
- **One query API:** distance, gradient and closest point. Paths, cameras and behaviours use it too.

### Fields

- A coarse 3D velocity grid (air or water), using stable fluids on the CPU in the worker.
- Sources: the cursor, moving bodies, wing strokes and jets.
- Sinks: obstacles from the SDF.
- Bodies feel it as drag and lift. Particles (pollen, dust, snow, ink) ride it.
- Keep the resolution small and measured.

### Perception and behaviour framework

- Senses read the world and the fields: light, flow, vibration, the distance and velocity of the cursor body.
- Utility-based needs produce intentions. Memory decays over time.
- No thresholds that flip whether something is noticed: attention is continuous.

### Host

- A worker host and message protocol, with a main-thread fallback.
- Input events go in with timestamps; the solver consumes them at its own step.
- No `SharedArrayBuffer`: it needs cross-origin isolation headers that we do not want on the site.

### Determinism and maths

- Same seed and same inputs give bit-identical state, in Node and in the browser worker.
- The core avoids engine-dependent maths (`Math.sin`, `Math.exp`, `Math.pow` and so on). Use the core's own approximations, and test them.

### Debug views

- Overlay colliders, the SDF slice, contacts and penetrations, field arrows, constraint error, the behaviour's needs and intention, and the step time.
- Toggle them with a dev-only key.

### Invariant suite

`pnpm --filter @mourad/sim test:invariants` runs N seeded episodes headless in Node and fails on any of:

- any collider pair overlapping by more than 0.5 mm at world scale, in any step
- any body moving further in one step than its speed allows (teleports)
- NaN or Inf
- energy blow-up
- joint limits violated
- determinism drift between two runs of the same episode

Episodes combine scripted play with adversarial cursors: random walks, extreme speeds, holds at every surface, and grab-and-yank where direct play applies. **It must run 10 000 episodes in a few minutes on this machine and in CI.**

### Phase 1 test scene: a stand-in for the butterfly's world

This is not the final creature. It proves the core on what phase 3 needs:

- **The butterfly:** two wing shells per side (fore and hind), hinged to a three-segment body. Six legs as short jointed chains, four walking and two reduced. Antennae as rods.
- **Its flight:** driven by wing strokes and forces in the air field. It plans paths through the SDF with a margin from every stem and petal.
- **Its landing:** lands on a petal with foot adhesion, and the petal bends under its weight.
- **The plants:** flowers as rods with springy heads and bendable petals, and a patch of grass blades near the cursor as rods.
- **The branch:** a branch SDF.
- **The cursor:** a soft body in the air field that pushes flowers and grass and stirs pollen. Holding still invites a landing on it (direct play).

**Gate for phase 1:** the invariant suite passes 10 000 episodes of this scene with zero failures. A 60 fps capture of the scene (debug shading is fine) shows contact, landing and wind clearly.

## Phase 2: `packages/render`

A new package, `@mourad/render`.

### Renderer

- three.js (the repo's version) with `WebGPURenderer` and TSL, using its automatic WebGL2 fallback.
- No React inside the package; the app mounts it as today.

### The engraving as a TSL pass

- Port the striation look exactly: tone to line width, ramp, saturation, coverage, mip bloom, line phase from the centre, accent from the tokens.
- Match it against today's `packages/creatures/src/engine/lines.ts` on a fixed reference scene, at the 240 px band and at hero size. **Pixel difference SSIM ≥ 0.98.**
- The lit scene feeds it: PBR materials (wet skin, glaze, chitin, scales with iridescence, translucent membranes).

### Engraving channels and lookdev

- Materials output the engraving channels from `08` (tone, ramp, saturation, region masks).
- Build a **lookdev viewer** (dev only): any asset through the real pass at card size and hero size, under the world light and the cursor light, beside its plain render. Asset acceptance in `08` uses it.

### Running in the worker

- `OffscreenCanvas` rendering in the same worker as the simulation, where the browser supports it (WebGPU or WebGL2 in workers). Otherwise fall back to the main thread.
- Measure which browsers take which path.

### Assets

- A loader for our packed geometry format (quantised, interleaved; written by an offline script from Blender exports) and KTX2 textures.
- Skinned meshes driven by the simulation's skeleton.
- A credits manifest per asset (`08` licence rules).

### GPU compute and tiers

- Instanced grass and stems driven by the simulation (the near blades) and by the field (the rest).
- Particles (pollen, dust, motes) advected by the field.
- **Capability tiers:** measure on real devices and pick per device: full, reduced (lower resolution, fewer instances), or still.

**Gate for phase 2:**

- The engraving matches (SSIM ≥ 0.98).
- The phase 1 scene, now rendered properly with placeholder materials, runs at a steady 60 fps on a mid-range laptop and a mid-range phone in the full or reduced tier, measured on real hardware.
- Main-thread time stays under 2 ms per frame at p95 with the worker path.
- The lookdev viewer works.

## Not in this prompt

- The final butterfly asset and behaviour (phase 3).
- The cards, the Studio hero and the stop control (phase 6).
- Any change to the live cards.

## Review gates (all must pass; fix every finding and re-run until clean)

1. **Build:** typecheck, lint and build all pass; the new packages are tree-shaken from anything that doesn't use them.
2. **Invariants:** 10 000 episodes, zero failures, plus a report of the run time.
3. **Determinism:** the same episode gives the same state hash in Node and in Chrome's worker.
4. **Feel, on real hardware:** 60 fps captures of the test scene. Every item of the feel checklist judged, with timestamps.
5. **Engraving parity:** the SSIM numbers and side-by-side sheets.
6. **Performance:** frame times on a mid laptop and a mid phone, per tier and per browser, from the production build; package sizes gzipped.
7. **Review:** `review-animations` on the solver-driven motion and `/impeccable critique` on the test scene's captures. The critique checks only motion and contact quality; looks come in phase 3.

**Report:** the capture paths, the reference picks, the invariant and determinism results, the SSIM, frame times and sizes, and anything in 07 you think is wrong, with evidence. Keep it short.
