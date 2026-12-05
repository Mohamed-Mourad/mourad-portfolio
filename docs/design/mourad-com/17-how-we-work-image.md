# 17 · How we work: the team image (prompts)

Status: prompts for the founder's image-generation agent, 4 Dec 2026.

**The idea (founder):** one room, one team. Studio, the larger group, builds software calmly and productively. Labs experiments: robots, odd hardware, things like a keyboard built into a game controller. Robotics is folded into Labs, so the Labs bench carries a small finishing robot at work on a test panel.

**Five variations, each fully specified:**

| | Variation | Staging |
| --- | --- | --- |
| A | The round table | One round table for everyone |
| B | The open floor | Scattered tables, startup style |
| C | The long table | One table, one-point perspective |
| D | The mezzanine | Labs upstairs, Studio below |
| E | The cutaway | An isometric section drawing |

Each prompt is self-contained: paste one whole block into the agent. Every one shares the same cast, art direction and exclusions, so the five can be compared like for like.

## Choices made for every variation (and why)

- **Ratio 5 : 3.** Five Studio engineers and three Labs researchers, so Studio reads as the bigger part.
- **"The work is the only light."** The same art direction as the hero's works scenes: night, no ceiling lights. The room is lit only by screens, desk lamps and the Labs bench lamp, so the image belongs to the site.
- **Palette from the site:**
  - near-black shadows `#0c0c0d`
  - warm paper highlights `#f4f4f1`
  - two accents, each only where it means something: Studio coral `#ff6a4d` on the Studio wall display, Labs blue `#2f6bff` on the Labs robot's status lights and the oscilloscope trace
  - no teal-and-orange grade
- **Engraving-friendly.** The site can engrave images in its bars of light (spec 16, section 3), so every prompt asks for strong silhouettes, clear value separation, and large areas of near-black.
- **No logos and no readable text anywhere.** The "PS5 controller" becomes "a twin-grip game controller shell, no logos". Sony's design and marks shouldn't appear on a company site, and generators turn text into gibberish.
- **A Cairo team.** Egyptian and North African faces, one Studio designer in a hijab, and ages from the early 20s to the 40s.
- **One bridge moment per image.** Someone from Labs and someone from Studio look at the same thing, because Labs feeds Studio.
- **Size:** 21:9 (3024 × 1296) for the desktop section. Keep the main action inside the centre 70% of the width so a 4:3 crop works on phones.

---

## Prompt A · The round table

```
A cinematic, painterly photograph of an eight-person software studio at night in Cairo, all seated around one large round table, 21:9, 3024×1296. The room is lit only by the work: monitor glow, one warm ring light hanging over the table, and a small magnifier lamp at the Labs side. No ceiling lights, no windows lit. Deep near-black shadows (#0c0c0d) filling at least 40% of the frame, highlights in warm paper white (#f4f4f1), low overall saturation. Exactly two accent colours: soft coral (#ff6a4d) from a Studio wall display, and small points of electric blue (#2f6bff) from the Labs robot's status LEDs and an oscilloscope trace. Fine 35mm film grain, gentle halation around light sources, no lens-flare stars.

CAMERA: 35mm lens, camera 2.6 m high at the edge of the room, tilted down 32 degrees, three-quarter view across the table. The table fills the lower two-thirds of the frame, centred slightly left. f/2.8, focus on the centre of the table; the far wall falls softly out of focus.

SET: a 4.2 m round table in blackened oak. Above it hangs a thin circular LED ring, warm 2700K, one metre above the tabletop: the main light. The far three-fifths of the table (the back and right arcs) is Studio: tidy, ultrawide monitors on black arms, slim mechanical keyboards, two matte ceramic coffee cups, one small plant. The near two-fifths (front-left arc, closest to camera) is Labs: a cutting mat, a desktop 6-axis robot arm in matte white with exposed cables, a 30 cm square drywall test panel half-plastered, an oscilloscope, breadboards, a soldering station with a magnifier lamp, coiled cables kept in neat loops. Behind Studio, a large freestanding display shows a project board of coral and grey cards (no readable text). In the exact centre of the table, a small wheeled robot about 25 cm tall, with a mast and a white body, is driving from the Labs side towards the Studio side, carrying a finished keyboard: the bridge between the teams.

PEOPLE (positions given as clock positions around the table seen from above, 6 o'clock nearest the camera):
- S1, 12 o'clock, standing: woman, early 30s, Egyptian, dark hair in a low bun, charcoal knit sweater, the tech lead. Behind her chair, turned three-quarters to the display, right arm raised, touching a coral card on the screen with a stylus, mid-explanation, calm.
- S3, 11 o'clock, seated: woman, mid-20s, sand-coloured hijab, oversized cream shirt, a product designer. Leaning slightly forward over a large pen display lying flat, drawing an interface with a stylus, eyes on the drawing, focused.
- S2, 1 o'clock, seated: man, late 20s, short black beard, plain black T-shirt, over-ear headphones resting around his neck. Both hands on his keyboard mid-keystroke, looking at an ultrawide monitor of blurred dark-theme code.
- S5, 2 o'clock, standing beside S2: man, early 20s, curly dark hair, olive hoodie. Leaning in with his left hand on the back of S2's chair, pointing at S2's screen with his right index finger, half-smiling: pair programming.
- S4, 3 o'clock, seated: man, mid-40s, salt-and-pepper hair, thin black-rimmed glasses, navy overshirt, the senior engineer. Leaning back in his chair, laptop on his knees, a coffee cup in his right hand, reading, relaxed and unhurried.
- L1, 8 o'clock, seated, closest to the camera on the left: woman, late 20s, short cropped black hair, black work shirt with rolled sleeves, safety glasses pushed up on her head. Soldering under the magnifier lamp a custom mechanical keyboard built into the shell of a twin-grip game controller (no logos), keycaps across the controller's face. Iron in her right hand, solder in her left, a thin curl of smoke catching the lamp light.
- L2, 7 o'clock, standing: man, early 30s, tall and lean, grey hoodie. Holding a tablet in his left hand and tapping it with his right, watching the robot arm beside him move a small trowel across the drywall test panel. Lit from below by the tablet's glow.
- L3, 9:30, seated sideways on a stool: man, mid-20s, neat moustache, dark utility vest over a white T-shirt. Holding a bare green circuit board up towards the ring light, one eye closed, checking it. He is the one turned towards the Studio side: S3 has glanced up from her drawing to look at the same board (the bridge moment).

Nobody looks at the camera. Real, unposed body language: work, not celebration.

AVOID: logos, brand marks, readable text, letters, numbers, UI text; faces looking into the lens; stock-photo smiles, high-fives or thumbs-up; holograms; neon or cyberpunk colour; teal-and-orange grading; a messy cable tangle on the Studio side; cartoon, anime or 3D-render plastic look; extra or fused fingers; distorted hands; warped tables or monitors.
```

---

## Prompt B · The open floor

```
A cinematic, painterly photograph of an eight-person studio at night on the open floor of a converted Cairo warehouse, scattered tables in the spirit of an early San Francisco startup, 21:9, 3024×1296. The room is lit only by the work: monitors, three warm desk lamps, a bench lamp at the Labs table. Ceiling lights off. Tall steel-framed windows along the back wall show a distant city at night as soft out-of-focus lights, no recognisable landmarks. Deep near-black shadows (#0c0c0d) over at least 40% of the frame, warm paper-white highlights (#f4f4f1), low saturation. Exactly two accents: soft coral (#ff6a4d) from a Studio wall display, small points of electric blue (#2f6bff) from the Labs robot's LEDs and an oscilloscope trace. Fine 35mm film grain, soft halation, no lens-flare stars.

CAMERA: 24mm lens, eye level at 1.45 m, standing in the front-left corner of the floor and looking diagonally across it, so the space reads in three layers: Labs in the foreground left, Studio in the middle ground, the windows behind. f/5.6, everything from the foreground bench to the Studio tables acceptably sharp; the windows soft.

SET: polished grey concrete floor, two raw concrete columns, a worn dark rug under the Studio tables, two tall potted olive trees. Four tables at different angles:
- Foreground left, Labs: a heavy steel workbench running out of frame on the left, a pegboard of tools behind it, a 3D printer mid-print, a matte white 6-axis robot arm troweling a 30 cm drywall test panel, an oscilloscope, breadboards.
- Middle ground centre, Studio: a long standing desk with two ultrawide monitors.
- Middle ground right, Studio: a round café table with laptops.
- Back right, Studio: a large wall display of coral and grey project cards (no readable text).

PEOPLE:
- L1, foreground left, seated at the steel bench, three-quarters to the camera: woman, late 20s, short cropped black hair, black rolled-sleeve work shirt, safety glasses pushed up on her head. Soldering a custom keyboard built into a twin-grip game-controller shell (no logos) under the bench lamp. Head down, absorbed.
- L2, foreground left of centre, standing: man, early 30s, tall, grey hoodie. Holding a tablet, watching the robot arm finish a pass on the panel, his weight on one leg. Lit from below by the tablet.
- L3, foreground right of the bench, half-turned towards Studio: man, mid-20s, neat moustache, utility vest. Carrying the finished controller-keyboard in both hands, walking towards the Studio standing desk mid-step. The bridge moment: S5 at the standing desk has turned to look at it.
- S2, middle ground, at the standing desk: man, late 20s, short black beard, black T-shirt, headphones around his neck. Typing, eyes on the screen.
- S5, beside S2: man, early 20s, curly hair, olive hoodie. Turned away from his screen towards L3, one hand still on the desk, curious.
- S3, middle ground right, at the café table: woman, mid-20s, sand-coloured hijab, oversized cream shirt. Drawing on a tablet with a stylus, legs crossed, calm.
- S4, café table, opposite S3: man, mid-40s, salt-and-pepper hair, black-rimmed glasses, navy overshirt. Leaning back, coffee in hand, reviewing S3's screen over the table.
- S1, back right, standing at the wall display: woman, early 30s, dark hair in a low bun, charcoal knit sweater. Arranging coral cards on the display with a stylus, seen in profile, small against the big glowing board.

Nobody looks at the camera. Real, unposed work.

AVOID: logos, brand marks, readable text, letters, numbers, UI text; faces looking into the lens; stock-photo smiles or high-fives; holograms; neon or cyberpunk colour; teal-and-orange grading; a messy Studio side; cartoon, anime or 3D-render plastic look; extra or fused fingers; distorted hands; warped furniture.
```

---

## Prompt C · The long table

```
A cinematic, painterly photograph in strict one-point perspective: one long table running straight away from the camera down the middle of a narrow, high studio at night in Cairo, eight people working along it, 21:9, 3024×1296. Lit only by the work: a single row of five warm linear pendant lights directly above the table (2700K), plus monitor glow and one bench lamp. The far end of the room is a tall window onto a dark night sky with faint, soft city light. Deep near-black shadows (#0c0c0d) over at least 40% of the frame, warm paper-white highlights (#f4f4f1), low saturation. Exactly two accents: soft coral (#ff6a4d) from a Studio display, small points of electric blue (#2f6bff) from the Labs robot's LEDs. Fine 35mm film grain, soft halation, no lens-flare stars.

CAMERA: 50mm lens, centred exactly on the table's axis at the near end, camera height 1.25 m, perfectly level, no tilt. The vanishing point sits on the centre of the far window. Symmetrical composition: Studio along the left side of the table, Labs along the right. f/4, the people sharp, the window soft.

SET: a 9 m table in blackened oak. Left side (Studio, five seats): matching slim monitors on arms evenly spaced, slim keyboards, a disciplined rhythm. Right side (Labs, three seats, more space each): a matte white 6-axis robot arm troweling a 30 cm drywall test panel, an oscilloscope, a soldering station with a magnifier lamp, a small wheeled robot with a mast, breadboards. At the far end of the left wall, a tall display of coral and grey project cards (no readable text).

PEOPLE (left side front to back, then right side front to back):
- S4, left, nearest: man, mid-40s, salt-and-pepper hair, black-rimmed glasses, navy overshirt. Seated, turned slightly towards the table's axis, coffee in hand, reading his monitor. Calm authority.
- S2, left, second: man, late 20s, short beard, black T-shirt, headphones around his neck. Typing, shoulders square to his screen.
- S5, left, third, standing behind S2: man, early 20s, curly hair, olive hoodie. Hand on S2's chair back, pointing at S2's screen.
- S3, left, fourth: woman, mid-20s, sand-coloured hijab, oversized cream shirt. Drawing on a pen display. She has looked up and across the table at L2's tablet (the bridge moment).
- S1, left, far end, standing at the tall display: woman, early 30s, low bun, charcoal knit sweater. Moving a coral card with a stylus, in profile, small in the distance.
- L1, right, nearest: woman, late 20s, short cropped hair, black rolled-sleeve work shirt, safety glasses on her head. Soldering a keyboard built into a twin-grip game-controller shell (no logos) under the magnifier lamp. Her lamp is the brightest point in the near frame.
- L2, right, middle, standing: man, early 30s, tall, grey hoodie. Holding up a tablet that faces across the table towards S3, showing her the robot arm's path, while the arm finishes a stroke beside him.
- L3, right, far: man, mid-20s, moustache, utility vest. Kneeling on his chair to adjust the small wheeled robot's mast with a hex key.

Nobody looks at the camera. Unposed work.

AVOID: logos, brand marks, readable text, letters, numbers, UI text; faces looking into the lens; stock-photo poses; holograms; neon or cyberpunk colour; teal-and-orange grading; broken symmetry or a tilted horizon; cartoon, anime or 3D-render plastic look; extra or fused fingers; distorted hands; warped monitors.
```

---

## Prompt D · The mezzanine

```
A cinematic, painterly photograph of a two-level studio at night in Cairo: a wide ground floor where five people build software, and a steel mezzanine above and behind it where three people experiment with robots and hardware, 21:9, 3024×1296. Lit only by the work: monitors and two warm desk lamps below, one hard warm bench lamp and a small work light up on the mezzanine. No ceiling lights. Deep near-black shadows (#0c0c0d) over at least 40% of the frame, warm paper-white highlights (#f4f4f1), low saturation. Exactly two accents: soft coral (#ff6a4d) from a ground-floor Studio display, small points of electric blue (#2f6bff) from the robot's LEDs on the mezzanine. Fine 35mm film grain, soft halation, no lens-flare stars.

CAMERA: 28mm lens, camera on the ground floor at the front-right corner, height 1.6 m, tilted up 8 degrees so both levels read. The mezzanine edge, a black steel balustrade with a thin mesh infill, crosses the upper third of the frame from left to right. A steel stair rises on the left from the ground floor to the mezzanine. f/5.6, both levels sharp.

SET:
- Ground floor (Studio, the larger space, lower two-thirds of the frame): two long white-oak desks with ultrawide monitors on arms, slim keyboards, a dark rug, one tall olive tree. On the back wall, a big display of coral and grey project cards (no readable text).
- Mezzanine (Labs, upper third): a steel workbench along the balustrade with a matte white 6-axis robot arm troweling a 30 cm drywall test panel, an oscilloscope, a pegboard of tools, a soldering station with a magnifier lamp.

PEOPLE:
- L1, mezzanine left, seated at the bench in profile: woman, late 20s, short cropped hair, black rolled-sleeve work shirt, safety glasses on her head. Soldering a keyboard built into a twin-grip game-controller shell (no logos). Her lamp casts a cone of warm light down through the mesh.
- L2, mezzanine centre, standing at the balustrade: man, early 30s, tall, grey hoodie. Leaning on the rail with one forearm, tablet in his other hand, watching the robot arm behind him and half-turned to call down to the floor below.
- L3, on the stair, halfway down, mid-step: man, mid-20s, moustache, utility vest. Carrying the small wheeled robot (white body, mast) down in both arms towards Studio: the bridge moment.
- S5, ground floor, at the foot of the stair: man, early 20s, curly hair, olive hoodie. Looking up at L3 with one hand raised to take the robot.
- S2, ground floor, first desk: man, late 20s, short beard, black T-shirt, headphones around his neck. Typing.
- S3, first desk, beside S2: woman, mid-20s, sand-coloured hijab, oversized cream shirt. Drawing on a pen display, head tilted.
- S4, second desk: man, mid-40s, salt-and-pepper hair, black-rimmed glasses, navy overshirt. Standing, one hand on the desk, the other holding a coffee, reviewing a monitor.
- S1, at the back-wall display: woman, early 30s, low bun, charcoal knit sweater. Arranging a coral card with a stylus, in profile.

Nobody looks at the camera. Unposed work.

AVOID: logos, brand marks, readable text, letters, numbers, UI text; faces looking into the lens; stock-photo poses; holograms; neon or cyberpunk colour; teal-and-orange grading; a cluttered ground floor; cartoon, anime or 3D-render plastic look; extra or fused fingers; distorted hands; warped stairs or railings.
```

---

## Prompt E · The cutaway

```
An architectural cutaway illustration of a small studio at night in Cairo, seen in true isometric projection (30 degrees, no perspective) from above and in front, like a section drawing of a dollhouse, 21:9, 3024×1296. Hand-inked fine black linework with soft gouache washes, the paper tone (#f4f4f1) used only for lit surfaces, everything unlit falling into deep warm near-black (#0c0c0d). Two accents only: soft coral (#ff6a4d) on the Studio wall display, small points of electric blue (#2f6bff) on the Labs robot's LEDs. The light comes only from the work, and is painted as visible pools: monitor glow, desk lamps, one bench lamp. Subtle paper texture, slightly irregular ink lines, no gradients that look digital.

COMPOSITION: two rooms side by side on one floor slab, the front walls and ceiling cut away at waist height so everything inside is visible. The larger room on the right, two-thirds of the width, is Studio; the smaller room on the left, one third, is Labs. An open doorway in the shared wall joins them. The whole building floats centred on a near-black ground with generous margin on every side.

STUDIO (right room): two long desks in a row, ultrawide monitors on arms, slim keyboards, a rug, one potted olive tree, a large display on the back wall of coral and grey cards (no readable text).
- S1, standing at the display, moving a coral card with a stylus.
- S2, seated, typing, headphones around his neck.
- S5, standing behind S2, pointing at his screen.
- S3, in a sand-coloured hijab, seated, drawing on a pen display.
- S4, salt-and-pepper hair and glasses, leaning back with a coffee and a laptop.

LABS (left room): a steel workbench along the back wall with a pegboard of tools; a matte white 6-axis robot arm troweling a small drywall test panel; an oscilloscope; a 3D printer; a soldering lamp.
- L1, short cropped hair, safety glasses on her head, seated, soldering a keyboard built into a twin-grip game-controller shell (no logos).
- L2, tall, grey hoodie, standing with a tablet beside the robot arm.
- L3, moustache, utility vest, standing in the doorway between the rooms and handing the small wheeled robot (white body, mast) through to S5, who has turned to take it: the bridge moment.

All eight figures are small but precise, with readable poses and no facial detail needed. Nobody faces the viewer.

AVOID: logos, brand marks, readable text, letters, numbers; perspective distortion (keep true isometric); 3D-render or plastic look; cartoon or chibi proportions; neon colour; heavy outlines; drop shadows; clutter; extra rooms or floors.
```

---

## After the founder picks one

- **Layout:** the chosen image replaces the Platforms figure in section 02. It sits full measure at 21:9, with the key under it as three columns, then how a Studio commission works.
- **Engraving:** it is engraved in the bars of light at rest and develops into the real image on view (spec 16, section 3), like News.
- **Licence:** check the image agent's licence terms for commercial use before it ships.

---

## The chosen direction: a line drawing (founder, 4 Dec 2026)

**What happened.** The cutaway and the mezzanine came out best (`docs/images/`). But the founder will not show realistic people, not even generated faces. A photograph also claims a real room and a real team, and the space is not rented yet. Until it is, the image must read plainly as an illustration.

**The decision: a monoline drawing of the cutaway**, made as black ink on white so it can be traced to SVG. Why:

- **It is honest by its medium.** A drawing is understood as an idea of how the team works, not a record of a room. A photograph behind textured glass would still claim a real space and a real headcount.
- **It belongs to the site.** Everything on the site is line and light: the name's bars, the works' engraved figures, the Platforms figure. A photograph would be the only one on the page.
- **The cutaway is the clearer story.** Two rooms, Labs and Studio, with Studio the bigger, and the handoff at the door between them. That is exactly the two arms now that Robotics is part of Labs. The mezzanine prompt is kept below for comparison.
- **The figures are faceless.** Heads are an outline and a hair shape, nothing more, so no one reads as a real person.
- **It can come alive on the site.** Once traced to SVG, the line can be recoloured Lamp Paper on Wall Black. It can draw itself once when the section comes into view, the way light travels the name, with coral and blue added by hand only on the display and the robot's lights.
- **The textured-glass photograph is the right image later.** Shoot it for real once the space exists: real people, behind fluted glass, as in Pelmatech (inspo 02).

**Attach `docs/images/The cutaway.jpg` to the agent as a composition reference.**

### Prompt F · The cutaway, monoline

```
A monoline ink illustration: a fine black line on pure white, every line the same weight (about 2 px at 3024 px wide), no shading, no hatching, no fills, no grey tones, no colour, 21:9, 3024×1296. Drawn as if with one technical pen in long, confident, unbroken strokes, few lifts, no sketchy doubled lines, no stray marks; every shape closed and clean, so it can be traced to vector. Generous white margin on every side.

Follow the attached reference for composition, projection and staging exactly: an architectural cutaway in true isometric projection (30 degrees, no perspective) of two rooms side by side on one floor slab, the front walls cut away. The smaller room on the left (one third of the width) is Labs; the larger room on the right (two thirds) is Studio; an open doorway in the shared wall joins them. Draw the floor slab's thickness and the cut wall edges as clean double lines, like a section drawing.

PEOPLE: eight figures, drawn simply and correctly proportioned, adults, each in one clear readable pose. FACELESS: every head is only its outline and the shape of its hair or headscarf; no eyes, no nose, no mouth, no ears, no beard detail, no glasses. Hands simplified: a mitten shape with a thumb, holding objects clearly; no individual fingers. Clothes are outlines only, with one or two folds at most.
- Labs, seated at the bench: soldering a keyboard built into a twin-grip game-controller shell, with a magnifier lamp beside her.
- Labs, standing beside a small robot arm that is smoothing a square test panel: holding a tablet.
- Labs, in the doorway: handing a small wheeled robot (a box body with a mast) through to a Studio figure who reaches out to take it.
- Studio, seated at a standing desk with two monitors: typing.
- Studio, in a headscarf, seated at a round table: drawing on a tablet.
- Studio, seated across the round table: leaning back, holding a cup, laptop open.
- Studio, standing at a large wall display: placing a card on it.

OBJECTS, few lines each and no text anywhere:
- Labs: a pegboard of tools, a 3D printer, the robot arm, an oscilloscope (a box with a blank screen), the bench.
- Studio: monitors with blank screens, a desk lamp, a potted olive tree drawn as a few loose leaf outlines, a rug as a simple rectangle, and the wall display holding a grid of plain rectangles (cards).

AVOID: faces or facial features of any kind; realistic people; text, letters, numbers or logos; shading, gradients, cross-hatching, fills or grey wash; colour; sketchy or doubled lines; perspective distortion; extra rooms; clutter.
```

### Prompt G · The mezzanine, monoline (for comparison)

```
A monoline ink illustration: a fine black line on pure white, every line the same weight (about 2 px at 3024 px wide), no shading, no hatching, no fills, no grey, no colour, 21:9, 3024×1296. Long, confident, unbroken strokes, few lifts, no doubled lines, every shape closed so it can be traced to vector. Generous white margin.

Follow the attached reference (The mezzanine) for composition and camera exactly: a two-level studio seen from the ground floor's front-right corner. A steel mezzanine crosses the upper third with a mesh balustrade (drawn as a few diagonal lines, not every wire). A steel stair rises on the left. Simplify the brick walls to a few horizontal courses near the edges only; leave most wall surfaces white.

PEOPLE: eight faceless figures (head outline and hair or headscarf shape only; no eyes, nose, mouth, ears, beard or glasses), mitten hands with thumbs, clothes as outlines.
- Mezzanine: one seated at the bench, soldering a keyboard built into a twin-grip game-controller shell; one standing at the rail with a tablet, beside a small robot arm.
- Stair: one halfway down, carrying a small wheeled robot (a box body with a mast).
- Ground floor: one at the foot of the stair reaching up to take the robot; one typing at a monitor; one in a headscarf drawing on a tablet; one standing at the desk with a cup; one at a large wall display placing a card on a grid of plain rectangles.

AVOID: faces or facial features; realistic people; text, letters, numbers or logos; shading, gradients, hatching, fills or grey; colour; sketchy lines; clutter.
```

**After the drawing is chosen:**
- Trace it to SVG (potrace, or the agent's own vector export) and keep the line weight even.
- On the site, the line is Lamp Paper on Wall Black. It draws itself once on first view (stroke-dashoffset; reduced motion and Stop motion show it drawn), with coral only on the wall display's cards and blue only on the robot's lights.
- It replaces the Platforms figure in section 02, at full measure. On phones it is cropped to the doorway handoff, with the whole drawing a tap away.

---

## Revision: the rooms without the people (founder, 4 Dec 2026)

**What happened.** The monoline cutaway is strong, and inverted to Lamp Paper on Wall Black it belongs to the site. But even as a drawing, eight people claim a team and a headcount. The founder wants nothing on the page that could read as untrue. The model also kept drawing faces (a moustache, a beard, glasses).

**The decision: keep the rooms and the setups, and remove the people.** The work stays; only its makers step out. The story does not need them:
- **Studio is still the bigger room.**
- **The handoff is still at the door:** the small wheeled robot Labs built drives through the doorway on its own, carrying the finished controller keyboard to Studio.
- **Traces say "someone was just here":** a chair pushed back, a cup on a desk, the soldering iron in its stand, the robot arm mid-stroke on the panel, a laptop open, a card half-placed on the display.

An empty room drawn at night, mid-work, is honest, and it matches the site's rule that the work is the only light.

**Processing (done for the first monoline, `docs/images/`):**
- The white becomes transparent by brightness, not by picking one colour, so every line keeps its soft edge.
- The line becomes Lamp Paper `#f4f4f1`.
- Ask for 3024 px wide: the first came out at 1584 px, under the 2624 px a 2× screen needs at full measure. Or trace it to SVG (potrace), which is also what lets the line draw itself.

### Prompt H · The cutaway, monoline, no people

```
A monoline ink illustration: a fine black line on pure white, every line the same weight (about 2 px at 3024 px wide), no shading, no hatching, no fills, no grey tones, no colour, 21:9, 3024×1296. Drawn as if with one technical pen in long, confident, unbroken strokes, no sketchy doubled lines, no stray marks, every shape closed and clean so it can be traced to vector. Generous white margin on every side.

Follow the attached reference (The cutaway, monoline) for composition, projection, rooms and furniture exactly, but with NO PEOPLE anywhere: no figures, no bodies, no hands, no silhouettes, no reflections of people. An architectural cutaway in true isometric projection (30 degrees, no perspective) of two rooms side by side on one floor slab, the front walls cut away, the slab and cut wall edges drawn as clean double lines like a section drawing. The smaller room on the left (one third of the width) is a hardware lab; the larger room on the right (two thirds) is a software studio; an open doorway in the shared wall joins them.

The rooms are mid-work at night, as if everyone has just stepped out:
LAB (left room):
- a pegboard of tools and a 3D printer on the back bench
- a work chair pushed back from the front bench at an angle
- on that bench, a half-built mechanical keyboard inside a twin-grip game-controller shell, keycaps across its face, a soldering iron resting in its stand with one thin wisp of smoke rising, and a magnifier lamp
- a small robot arm on the second bench, stopped mid-stroke with a small trowel against a square test panel that is half smoothed
- an oscilloscope (a box with a blank screen) and a tablet lying face up

THE DOORWAY:
- a small wheeled robot (a box body on four wheels with a short mast) is driving through the doorway from the lab into the studio, carrying a finished controller-keyboard on its back: the only thing moving in the picture

STUDIO (right room):
- a standing desk with two monitors (blank screens), a keyboard and a cup, its chair turned away from the desk
- a potted olive tree drawn as a few loose leaf outlines
- a round table with two chairs, one pushed back; on the table a drawing tablet with its stylus, an open laptop and a cup
- a desk lamp on the round table
- a large wall display holding a grid of plain rectangles (cards), one card drawn slightly off the grid as if being placed
- a rug drawn as a simple rectangle

AVOID: people, figures, faces, hands or silhouettes of any kind; text, letters, numbers or logos; shading, gradients, cross-hatching, fills or grey wash; colour; sketchy or doubled lines; perspective distortion; extra rooms; clutter.
```


---

## As built (founder's image, 4 Dec 2026)

The founder generated Prompt H: `docs/images/The cutaway, monoline, no people.jpg` (1584×672). No people, no faces; Labs on the left, the larger Studio on the right, the small robot in the doorway carrying the controller keyboard. It replaces the Platforms figure in section 02.

**The trace.** The image is only 1584 px wide, so it is traced to SVG rather than served as a raster: `apps/mourad/public/how/cutaway.svg`, 237 KB raw, 69 KB gzipped, sharp at any width. Steps, so it can be redone when a new image comes:

1. Crop to the drawing plus 12 px (69, 22, 1515, 654 for this one).
2. Upscale 3× with Lanczos, Gaussian blur 1.2 px, threshold at 162 (lighter lines lose the small detail, heavier ones bloom on the dark wall).
3. `potrace bw.pbm -s --turdsize 8 --alphamax 1.0 --opttolerance 0.5 -u 1 --flat -C '#b9b8b2'`.
4. Strip potrace's doctype and metadata, set `width="1446" height="632"` and the viewBox.

**Colour.** Baked in Ink Soft (`#b9b8b2`), not Lamp Paper: it is a large field of line, and the name's light should stay the brightest thing on the page. It is one compound fill, so the coral on the display and the blue on the robot's lights from the earlier plan are not in; they would need the paths split by hand.

**Layout.** Full measure, natural ratio (about 2.29:1), served as an `<img>` with lazy loading and a full alt text. On phones it runs edge to edge. The key sits under it, each arm under its own room (Labs columns 1–5, Studio 7–12; two columns on tablets, one on phones), then how a Studio commission works, unchanged.

**Motion.** A traced fill cannot draw itself stroke by stroke, so instead a light passes across it once, Labs to Studio, the way the robot goes: a wall-coloured shade with a soft leading edge slides off to the right over 1.8 s (transform only) when the drawing first comes into view (the page's `data-light-once`). It is armed only when the page's script is live and motion plays, so with no script, Stop motion, reduced motion or forced colours the drawing is simply there.

**Removed.** `HowFigure.tsx` and the `?how=` switch. `@mourad/figures` is no longer imported by the app or transpiled; the package and its dependency line stay until the lockfile can be updated (it was locked on the founder's machine).

## Moved to /about (founder, 5 Dec 2026)

The drawing, its one-time light and its key left the home page: they sat between the visitor and the commission steps, and the two drawing styles competed. They are now `app/_sections/Rooms.tsx` (styles in `rooms.module.css`), in /about's Where we work, under Cairo and its clock. The home page's How we work is the commission alone, with the line "From your first message to launch, in four steps." (placeholder).

