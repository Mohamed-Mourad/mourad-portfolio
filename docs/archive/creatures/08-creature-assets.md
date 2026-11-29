# Creature assets: sourcing, licences and the shortlist

Status: **research done, purchases and confirmations pending** (23 Nov 2026). Every source here is raw material: each one goes through the engraving lookdev below before it ships. This file follows from `07-creatures-redo.md` decision 3: the models are made in-house, starting from the best open or paid models and scans, then adapted in Blender for the simulation.

## Licence rules

These rules apply to every asset. They decide what can ship on a public website.

| Licence | Usable on mourad.com? | What it needs |
| --- | --- | --- |
| **CC0 / public domain** | Yes | Nothing; credit anyway on the credits page |
| **CC BY 4.0** | Yes | Attribution on the site's credits page (author, title, licence, link) |
| **CC BY-SA** | Only if the adapted asset may itself be CC BY-SA | Avoid for anything we want to own |
| **CC BY-NC, research-only, editorial** | **No.** A company website is commercial use | — |
| **Marketplace royalty-free** (TurboSquid, CGTrader, Sketchfab/Fab Standard, Adobe Stock, RenderHub) | **Only with care** (see below) | The model must not be retrievable by visitors as a standalone file. Get written confirmation from the seller for web real-time use |

**Why marketplace licences need care.** They all allow commercial use, but forbid letting third parties extract the model:

- CGTrader allows commercial use as long as the model is incorporated into the product and nobody else can retrieve it on its own.
- TurboSquid allows games, including browser games, but only when the 3D files are part of a larger work and not in an open format that would give others the underlying model.
- Sketchfab's standard licence forbids any use that lets others download, extract or access the asset as a standalone file.

A glTF file loaded by a web page can be downloaded by anyone who opens the network panel. So a paid model ships only:

- in our own packed format (quantised, interleaved buffers written by our pipeline, not glTF), and
- with the seller's written OK for a public website.

CC0 and CC BY assets avoid the question entirely, which is why they come first below.

## Butterfly (phase 3, first)

**Species: the peacock butterfly, *Aglais io*.** Its wine-red ground and eyespots are already the Studio creature's look and sit on the Studio accent. Anatomy to get right, which generic models miss:

- It is a brush-footed butterfly (Nymphalidae): **four walking legs**, the forelegs reduced and held against the body.
- **The underside is near-black and bark-like.** At rest with wings closed it is cryptic, and the eyespots appear only when it opens.

### Shortlist

| # | Source | What it is | Licence | Verdict |
| --- | --- | --- | --- | --- |
| **A** | **Our own scan** of a pinned *Aglais io* specimen (bought from an entomology supplier), macro photogrammetry plus flat dorsal and ventral wing photography | Exactly our species, any resolution we want | **Ours outright** | **Recommended gold path.** Cheap specimen, a day of shooting. It also makes a true story for Studio: "we scanned it". Gives the wing textures at whatever resolution the engraving needs |
| **B** | **"The Art of 3D Insects"**: 20 models made by Adobe with the Natural History Museum, London, from NHM specimen images. Includes ***Inachis io*** (the peacock's old name), *Polygonia c-album* and *Ornithoptera alexandrae*. The models are free on Adobe Stock; the NHM data portal lists the set as CC0 | Artist-made from real specimens, curated | **Unclear:** CC0 on the NHM portal, but distributed through Adobe Stock, whose terms forbid uses that let a third party extract the asset | **Strong base if the licence is confirmed.** Action: download it, inspect it in Blender, and email NHM Digital Collections (the dataset's contributor is Jennifer Pullar) to confirm CC0 covers the models themselves |
| **C** | **Virginia Tech entomology collection: Tiger Swallowtail.** Photogrammetry by the University Libraries at Virginia Tech, 149.5k triangles | A real specimen, scanned | **CC BY 4.0**, downloadable | **Use for body and leg morphology** (thorax, abdomen, leg segments, antennae clubs), not for the wings (wrong species and family) |
| **D** | **Butterfly scanned with a KSCAN blue-laser scanner** (Scanology), 417.5k triangles | High-resolution geometry of a real specimen | **CC BY**, downloadable | Secondary reference for fine geometry (wing thickness, veins at the edge) |
| **E** | **Polygonal Miniatures** scanned butterflies: photogrammetry cleaned and retopologised in ZBrush, with UVs, textures and normal maps. Includes *Aglais urticae* (the peacock's genus) | Game-ready scans | RenderHub Extended Use; the same models are sold on TurboSquid and CGTrader under royalty-free terms | **Paid fallback.** Only in our packed format and with the seller's written OK |
| **F** | **Peacock butterfly (*Aglais io*) on CGTrader**, about $49: a static, realistic model aimed at accurate pattern and body | Sculpted | Royalty-free (no AI) | **Paid fallback for the wing pattern,** same conditions as E |
| — | Generic "rigged and animated butterfly" game assets (Sketchfab, OpenGameArt, CGTrader) | Low detail, stylised, canned flap cycles | Mixed | **Reject.** Below the bar, and our simulation replaces their rigs |
| — | Non-commercial or research-only sets (for example the University of Cyprus 3D butterflies, CC BY-NC moths) | — | NC or research-only | **Reject** for the site; private reference at most |

### Recommendation

- **Start with A**, our own scan, for the wings and the canonical look.
- **Use B** for the body, if NHM confirms the licence; **otherwise C and D**.
- **E and F** are the paid fallback if the scan slips. The packed format and written permission are required.

### Adapting it in Blender (in-house)

The output is our own simulation-ready asset, not the source model. Adapting is half the work; the other half is the engraving lookdev (next section).

1. **Wings:** single-sided membranes rebuilt on a vein-aligned mesh, so the solver's shell bends along real veins. The forewing and hindwing are separate, with the hindwing overlap correct.
2. **Wing maps:** dorsal and ventral colour, a scale-structure map (iridescence and glints), a thickness and translucency map, and the eyespot mask. Made from the scan or photography at 4K, then reduced for the web.
3. **Body:** head, thorax and abdomen as segments on a skeleton the simulation drives. Hair as shells or cards, so the engraving catches the fuzz.
4. **Legs:** four walking legs with tarsi plus reduced forelegs. Antennae with clubs. A coiled proboscis that uncoils.
5. **Colliders:** convex pieces for the body and the wing membranes, exported beside the render mesh.
6. **Export:** our packed binary for geometry, KTX2 for textures, and a manifest giving the credits line for each source.

Blender work can be driven through the Blender MCP connected on the founder's machine: inspection, cleanup scripts, bakes and previews.

## Polish for the engraving (every asset, every source)

**No downloaded or scanned model is usable as it comes** (founder, 23 Nov 2026). Our look is a line engraving: the striation pass turns brightness into line width and colour into a position on the arm's ramp. A model that looks good in a normal render can look like noise, or like nothing, through it. Every asset therefore goes through a lookdev stage, and is accepted only when it reads in the lines.

1. **Remove the light baked into scans.** Photogrammetry and specimen photos carry the studio lighting and shadows. Remove them (de-lighting) so the only light is ours; baked shadows engrave as stains.
2. **Re-author colour as the engraving's channels.** We don't ship photo albedo. Each texture becomes:
   - **tone:** the base value, which sets the line width
   - **ramp:** where on the arm's ramp a region sits (eyespot rings, veins, scales)
   - **saturation:** how much of the accent shows

   Painted from the source in Blender or Substance, with the ramp in the shader.
3. **Detail at the line's frequency.** The lines are 2.4–2.6 px apart. Detail finer than one line period aliases into sparkle; the white-static grass in the founder's review was exactly this.
   - Pre-filter every map to the line scale at card size and at hero size.
   - Carry fine relief in normals only where it shifts tone over several lines (wing scales, sucker rims, hair).
4. **Shape the forms for the lines.**
   - Silhouettes must read in a few strokes.
   - Curvature should give steady tone gradients rather than flat patches.
   - Specular must be controlled, so highlights land as deliberate thick strokes, not blown-out blocks.
   - Hard-surface parts (the spider) get bevels sized to catch one or two lines.
5. **Material regions that drive the shader:** masks for the eyespot, veins, the hair zones and the iridescent scale fields. The engraving pass can then treat each region on purpose: line weight, bloom, colour shift.
6. **Test through the real pass.** Every asset has a lookdev scene in the renderer, viewed through the actual engraving at card size (240 px band) and hero size, under the world's light and under the cursor's light. A sheet goes beside the reference plate.
   - **Acceptance:** the founder (or a senior reviewer) signs it off from those sheets and from 60 fps video, never from a Blender render.

**Planning:** this is a substantial part of each creature's phase, not a step after it. For the butterfly, expect the lookdev to take as long as the modelling and adaptation.

## Octopus (phase 4)

There is no scan-quality open model of the right standard. Options, best first:

1. **Scan a real octopus.** *Octopus vulgaris* is sold whole in Egyptian fish markets. One photogrammetry session (cleaned, posed relaxed) gives true anatomy, skin and suckers, and it is ours.
2. **CC BY sculpts on Sketchfab,** as a base or reference, after vetting each licence. For example, a CC BY octopus whose page asks for credit to the original author's model.
3. **Paid:** rigged *O. vulgaris* models (CGTrader, Superhive), with the same packed-format and permission conditions.

The mantle and arms are simulated (soft body and rods), so what matters from the source is the surface: skin relief, sucker geometry and chromatophore patterns. Topology is rebuilt for the solver anyway.

## Robot spider (phase 5)

The spider is a Mourad Robotics machine, so it should be **our own design** made in Blender, not a bought model. It should look engineered, using real references:

- **Open Dynamic Robot Initiative** (the Solo quadruped and its actuator modules): hardware drawings open-sourced under BSD 3-clause. Real actuator, belt and leg geometry for credible joints.
- **SpiderBot hexapod** (MIT licence): structure and leg layout reference.
- **Kraby hexapod:** designed in Blender, with Blender sources available to remix.

Each legged part becomes a rigid body with joint limits in the simulation, and the hard-surface materials feed the engraving.

## Next actions

| Action | Owner |
| --- | --- |
| Buy a pinned *Aglais io* specimen (and a spare) from an entomology supplier; plan the macro shoot (turntable, polariser, focus stacking) | Founder |
| Download the NHM × Adobe *Inachis io* model, inspect it in Blender, and email NHM to confirm CC0 covers the models | Claude, through the Blender MCP; the founder sends the email |
| Download the CC BY references (C, D) with credit lines recorded in `apps/mourad/content/credits` | Claude Code (phase 0) |
| Ask the Polygonal Miniatures seller about web real-time use, as a fallback | Founder (only if A slips) |
