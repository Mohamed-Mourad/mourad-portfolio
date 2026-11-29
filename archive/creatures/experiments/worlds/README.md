# The creature worlds (prototype set 2)

Founder-approved on 22 Nov 2026. These replace the first prototypes in `experiments/creatures/{butterfly,spider,octopus}/` as the spec for the cards. The first prototypes stay in the repo as history and as the parity reference for what `packages/creatures` ships today.

**Ported:** `packages/creatures` runs these worlds in the mourad.com arm cards (spec: `docs/design/mourad-com/06-creature-worlds.md`; parity harness: `pnpm --filter @mourad/creatures dev`). Capture hooks in all three: `?fixed`, `?ts=`, `?warm=`.

Each creature now lives in its own small world, roams it on its own, and has several cursor interactions to discover. Each folder holds a standalone `index.html` (no build step; Google Fonts in the prototype only) and a `preview.png`.

| Arm | Creature | World |
| --- | --- | --- |
| Studio | Butterfly (`butterfly/`) | A forest clearing: grass, flowers, a fallen branch with a leafy shoot, ferns, tree trunks and light shafts |
| Robotics | Robot spider (`spider/`) | A robotics workbench: breadboard, LED parts bin, hand-off pad, charging dock, DC motor and a desk robot arm on a pedestal |
| Labs | Octopus (`octopus/`) | The deep seabed: an old glazed jar half sunk in the sand (its den), rocks with tube worms, a crab, shells, marine snow, distant jellies |

## What changed from the first prototypes

- **They never rest for long.** Each one keeps choosing something to do: no perch, idle pose or hiding spot lasts more than a few seconds.
- **The cursor has more than one meaning**, so there is something to discover:

| Creature | The cursor is | Hover interactions | Tap actions (stage only) |
| --- | --- | --- | --- |
| Butterfly | The sun and a fingertip | Flowers open in the light and it basks. Move slowly near it in flight and it follows. Hold still and it lands on your fingertip (a ring fills first). Hold over a flower for 0.6 s and it flies there. A fast swipe: it claps its wings and flees to the far side | Tap it: eyespot warning. Tap the ground: a flower grows there and it visits it first |
| Spider | A laser pointer | Sweep the dot and it chases, then pounces. Point at something and hold: it walks over, scans it and names it. Circle it: it dances. A fast swipe across it: emergency stop, it folds up, then reboots | Tap the bench: drop an LED. The arm catches it mid-air (about 0.4 s) or the spider fetches it |
| Octopus | A lantern | The water is dark: the light reveals the scene, and plankton glow where it is swept. Linger near the octopus and it comes to look; hold still and an arm reaches out and touches the light (a ring fills first); it gets bored after about 11 s. Light the tube worms and they snap shut; light the crab and it raises its claws. A fast swipe: it inks and jets to the nearest cover (behind a rock or into the jar) and takes on that cover's colour and texture, a shade lighter so it can still be found | Tap the sand: drop a shell; it fetches it to the garden in front of its jar. Tap it: dark display; twice: it hides |

### Butterfly (forest)

- **Life:** flower to flower on slow beats and glides; uncoils its proboscis to feed; basks on a sunlit leaf of the branch with wings spread; rests side-on with wings folded. Perches last no more than about 7 s.
- **Scale:** the butterfly is the hero. Flowers are smaller than it is; only the branch is wider.
- **World:** a grass sward (wind in the vertex shader), daisies, coneflowers and umbels that sway and open in the light, a fallen branch with a leafy shoot, broad-leaf plants and ferns, engraved trunks behind, light shafts and motes. The camera follows the butterfly.
- **Hooks:** `?fixed`, `?ts=`.

### Robot spider (lab)

- **Life:** plugs LEDs into the breadboard until the row lights up, then celebrates. Scans the machines, spins up the motor, fist-bumps the arm, walks onto its dock when the battery runs low.
- **The arm runs a supply line:** it takes LEDs from the bin to the hand-off pad, checks each one the spider plugs in, returns a finished row to the bin and tidies stray parts. It plans around the spider with full capsule clearance (it rises, retracts or parks) and never passes through it.
- **Body:** a tetrapod gait with visible robotic joints. Feet stay on the bench and off obstacles; it walks around obstacles.
- **Hooks:** `?fixed`, `?ts=`.

### Octopus (deep sea)

- **Life:** walks on its arms over the sand (leading arms reach ahead, grip and pull), swims over rocks in pulses, probes crevices, digs, climbs onto its jar, cruises up high, and now and then squeezes into the jar and peeks out. It stalks the crab and pounces with its web spread; the crab always gets away. It gathers shells into an arc in front of the jar and sometimes rearranges them.
- **Body:** one rounded dome like the 🐙 emoji, with eye turrets and lids, slit pupils and its colour-changing skin; the arms carry the detail.
- **Physics:** the jar is a solid object. Inside, the body is pressed against its wall, and it squeezes through the mouth going in and out. Arm points that are inside the jar stay inside and can only leave through the mouth. The body and arms collide with rocks, sand and the jar's outside.
- **Hooks:** `?fixed`, `?ts=`, and for captures:
  - `?warm=s` runs the animals ahead without drawing
  - `?lamp=x,y` holds the lantern at a point given as stage fractions
  - `?threat=s` startles it that many seconds before the end of the warm-up
  - `?home=s` sends it home to the jar that many seconds before the end of the warm-up

## Reduced motion

Each prototype has a reduced path. Poses change without animation; nothing flies, swims, jets or walks.

- **Butterfly:** changes perch every few seconds without flying between them.
- **Spider:** cuts between tasks after a few seconds of stillness each, without walking.
- **Octopus:** rests at its porch, and dropped shells go straight into the garden.

The port must decide whether the butterfly's and spider's cuts suit a card under reduced motion (see prompt 04).

## Clean-room rules

Unchanged; see `../README.md`.
