# Mourad — Website Inspiration Board

Reference library for the Mourad website: the parent company, plus **Mourad Labs** (open-source work, design and product explorations, hardware experiments), **Mourad Studio** (client work) and **Mourad Robotics** (construction robotics, interior finishing once the building skeleton is complete).

The bar: someone lands on the page, says "wow", and immediately thinks *"these people must be very good."*

- Screenshots are in `./screenshots/`, captured 22 Nov 2026 at a 1440×900 desktop viewport (saved at 800 px wide).
- Entries 01–02 are the two hero references the founder supplied. Everything else was captured live.
- Hex values and font names are estimates from the screenshots, not taken from source code.
- "Observed" means seen while capturing. "Likely" means inferred from the frame.

---

## Contents

**A. Supplied references:** 01 FluxEdit · 02 Pelmatech
**B. Studios (→ Mourad Studio):** 04 basement.studio · 05 Active Theory · 06 Unseen Studio · 15 Locomotive · 16 Immersive Garden · (text only) Lando Norris by OFF+BRAND
**C. Labs and product companies (→ Mourad Labs and the parent brand):** 03 Linear · 07 Anthropic · 08 Vercel · 09 Teenage Engineering · 14 Cursor · 17 Raycast · 18 Ink & Switch
**D. Robotics (→ Mourad Robotics):** 10 Figure · 11 1X · 13 Physical Intelligence · 19 Bedrock Robotics · 12 Dusty Robotics
**E. Synthesis:** patterns, and what to steal for Mourad

---

# A. Supplied references

## 01 — FluxEdit (AI video editor concept)
![FluxEdit hero](screenshots/01-fluxedit-hero.png)

**Signal:** cinematic and calm, with an editorial serif over a technical monospace. It feels expensive and engineered at the same time.

**Frame and background**
- A full-bleed panel with 12–16px rounded corners, set inside a darker frame so it reads like a floating screen.
- Gradient, top to bottom:
  - near-black navy `#05081A`–`#0B1030`, with a sparse starfield of tiny white specks in the upper corners
  - a tall cone of electric blue (`#1E5BFF` → `#3B8BFF`) rising behind the headline, brightest on the vertical center line and fading to black at the sides
  - pale cyan-white just above the CTA
  - a warm pyramid of peach `#FFB59A` → orange `#FF7A45` rising from the bottom edge, with its apex exactly at the CTA
  - bottom corners in coral-red `#E8324A` → crimson `#B0123A`
- **Key texture:** the whole background is made of fine vertical striations, like a waveform or spectrogram stretched upward. It ties the visuals to audio and video and keeps the gradient from looking like a generic mesh gradient. The bars are denser and brighter near the center.

**Navigation (floating, no bar)**
- Logo, top-left: a five-bar rounded waveform glyph plus "FluxEdit" in a geometric/semi-mono sans, about 18px.
- Center links are monospace (DM Mono / Geist Mono style), 11–12px, white: "• Features" (a red-orange dot marks the active item), "AI Tools ⌄", "Pricing", "Resources", "Community".
- Right side, a nested pill group: an outer pill with a 1px white border at about 30% opacity, containing "Sign In" (plain text) and "Get Started Free" (a solid white pill with navy text).

**Headline block (dead center)**
- "Edit at the Speed / of *Thought*." in a high-contrast, slightly condensed editorial serif (Instrument Serif / PP Editorial New / Gambetta style), roughly 72–88px, leading about 1.0, slightly negative tracking.
- Only "*Thought*" is italic. The period stays upright.
- The subhead is monospace, 13–14px, white at 80%, on two lines with line-height about 1.6. A romantic serif over terminal-like body text.

**Stats (flanking the headline)**
- Left column, left-aligned: **3x** Faster Editing · **87%** AI Automation.
- Right column, right-aligned: **120K+** Active Creators · **2.4M** Videos Edited.
- The numbers use the headline serif at about 26–28px. Labels are 11px mono in muted blue-gray at about 60%. The proof is folded into the composition instead of sitting in a separate stats strip.

**Carousel arrows**
- 72–80px frosted-glass circles, far left and far right, vertically centered, with a 1px light border and a thin arrow. They imply the hero cycles through multiple scenes.

**"Try Now" orb (center CTA)**
- A circle about 90px wide at the apex of the warm glow, with a thin concentric outer ring about 10–12px out (likely pulsing).
- Frosted pink-white glass, with the logo glyph above "Try Now" in mono.

**Bottom cards (three product UIs peeking up and cropped by the bottom edge)**
Each card has a label of the form "• Name" in 11px mono above it.
1. **Media Library:** a cream frosted shell with a thick soft bezel. Inside is a 3-column thumbnail grid (glowing doorway 03:12, painted face 07:24, icy texture 16:05, with a second row cut off). Each thumbnail has a "•••" button at top-right and a dark duration pill at bottom-left.
2. **AI Color Enhancement:** a coral shell with a pink panel. It has a "Curves | HSL" segmented control, an "✦ Auto Enhance" white pill, and blue and red curves over a pale-blue histogram (which echoes the background striations), plus a draggable control point.
3. **Timeline Editor:** **rotated about 8–10° clockwise**, label included. The only asymmetric move on the page. A coral bezel holds a dark navy panel with a timecode ruler from 00:05 to 00:50, a playhead, a black-and-white film strip with one clip selected by ‹ › handles, and orange tracks such as "Flow Lifestyle".

**Steal for Mourad:** the three bottom cards map one-to-one onto **Labs / Studio / Robotics**. Also take the light-beam-plus-striation background, the serif + mono pairing, the stats folded into the layout, and the single rotated element.

---

## 02 — Pelmatech (fitness/health platform concept)
![Pelmatech hero](screenshots/02-pelmatech-hero.png)

**Signal:** kinetic, airy and premium. An asymmetric Swiss layout with functional UI used as decoration.

**Background**
- A motion-blurred photo of a person in motion. The silhouette is dark navy, center-left, with hot pink `#FF3D8B`, magenta and coral `#FF9A7A` smeared across the torso.
- Base color is cerulean `#2E9BE0`–`#4FB4EA`, fading to pale blue-lavender-white at the bottom-right.
- **Key texture: fluted/reeded glass.** Vertical ribs about 8–12px wide each refract a slightly offset slice of the image, with faint light and dark edges per rib. This turns a stock-feeling blur into something tactile and architectural.

**Navigation**
- Logo, top-left: a white interlocking-hooks mark plus "Pelmatech" in a medium grotesk (Inter / General Sans / Satoshi), about 20px.
- Center: a frosted pill container holding "• Home" (active, in its own brighter inner pill, with a **lime dot**), "Services ✦" (lime sparkle), "Product" and "About us", about 14px.
- Right: a solid white square button with a clock icon, and a frosted square button with a two-line hamburger icon.

**Floating schedule widget (top-right)**
- A frosted glass sheet about 270×330 with about 20px radius, blue-tinted, with a white drag handle on top, iOS-sheet style.
- A location row: pin icon plus "23 Tennis Court Lane, Sportstown, USA".
- Two inner session cards, "Mondays · Beginners" and "Thursdays · Advanced". Each shows Start/End labels, large times with a "⊙ 2h" duration chip between them, and a ruler of thin vertical tick marks along the bottom.
- ⚠️ The times are nonsense ("14:00 AM"). Placeholder carelessness like this kills credibility, so don't repeat it.

**Headline (bottom-left anchor)**
- "Your Personal / Health Companion": a white grotesk at medium weight, about 72–80px, leading about 0.95, negative tracking.
- Body copy at 14–15px, white at 85%, three lines, max width about 400px.

**CTAs (bottom-right, on the paragraph's baseline)**
- "Try for Free ↗" as a white pill, and "Schedule Demo ↗" as a plain text link.

**Feature rail (very bottom)**
- A full-width hairline with a **lime segment** under the first item, acting as an autoplay progress indicator.
- Five columns, each an icon plus two lines of text. The first item is full white with a lime icon. The other four are dimmed to about 45%. This implies an auto-cycling feature carousel.

**Steal for Mourad:** fluted glass over motion blur (it also reads like studs and framing, which suits construction), a single accent color used sparingly, a live-data glass widget (current Labs experiments, Studio availability, the next Robotics milestone), and a progress rail that cycles through the three arms.

---

# B. Studios → Mourad Studio

## 04 — basement.studio
![basement hero](screenshots/04-basement-hero.jpg)
![basement client wall](screenshots/04b-basement-clients.jpg)

**Signal:** "We're so good we don't need to explain ourselves." Then they show the client wall.

**Hero**
- Almost no UI. The whole viewport is a dark 3D scene of a cluttered basement interior, rendered through a **chunky dithered/pixelated shader**. Every surface is broken into blocky pixels in browns, grays and black, with occasional warm orange highlights (embers or screens).
- It reads as a real-time WebGL scene, not a video.
- The nav is a thin strip in tiny bold sans at about 11px. The "basement." wordmark is at top-left. The links in the middle are Home, Services, Showcase⁽²⁶⁾, People, Blog⁽¹⁹⁾ and Lab, with **superscript counts** as playful detail. On the right are a red-dot "● Online⁽³⁾" indicator showing live visitors, a dotted separator, and "Contact Us".
- At bottom center is a tiny two-state toggle, "HUMAN | MACHINE", with HUMAN in red. It likely switches the scene's rendering mode, a self-aware nod to human craft versus AI.

**Below the fold**
- A huge white grotesk statement, tightly kerned: "…powerhouse making cool shit that performs". The swearing is part of the brand voice.
- A short paragraph about partnering with ambitious startups.
- **"Trusted by Visionaries": a 6-column grid of dark tiles with 1px borders**, each holding one white logo: SpaceX, X, Vercel, Next.js, Linear, Cursor, Scale, WorldLabs, ElevenLabs, Mintlify, Harvey, Baseten, together.ai, Black Forest Labs, Profound, ROX, Factory, until labs, Modal, XBOW, Krea, Apollo, Cal.com, speakeasy…
- The HUMAN/MACHINE toggle stays pinned at the bottom.

**Steal for Mourad:** a hero that **is the work** (a live shader scene, not stock), a "live visitors" indicator, superscript counts in the nav, and a client wall as hard proof. Mourad Studio needs its own wall as soon as it has the logos, even if it starts with 6–8.

---

## 05 — Active Theory
![Active Theory hero](screenshots/05-activetheory-hero.jpg)

**Signal:** the pinnacle of WebGL craft. The site feels like a game engine.

- A pure black void with a soft cyan glow bleeding in from the bottom-left corner.
- In the center, a **3D chrome logo mark**: an "a" glyph inside a ring, made of iridescent metal with thin-film rainbow edges (cyan, violet, warm white).
- Two long ribbon or wire strands loop down from the ring into an **infinity / figure-8 shape**, surrounded by floating bokeh particles (green, gold and blue dots) like dust in light.
- **Observed on load:** a single chrome ring rotates in 3D on its own (a loader), then resolves into the full logo with ribbons and particles.
- The only UI is "SCROLL DOWN" in tiny spaced mono above the logo, and a small frosted pill at top-right reading "WORK —— CONTACT", with a line between the two words.
- No headline and no pitch. The craft is the pitch.

**Steal for Mourad:** a single hero object rendered beautifully (the Mourad mark in brushed metal, glass or concrete?), a loader that becomes the hero, and a two-word nav. Brutal confidence.

---

## 06 — Unseen Studio
![Unseen gate](screenshots/06-unseen-gate.jpg)
![Unseen hero](screenshots/06b-unseen-hero.jpg)

**Signal:** taste and wit. The studio feels like art directors first, developers second. Its "2025 Wrapped" site won Awwwards Site of the Day in March 2026.

**Gate (first screen)**
- A flat dusty-pink background (`#E8DDD8`).
- A pair of **cartoon googly eyes** in the center (likely tracking the cursor), "UNSEEN STUDIO®" in small caps, a three-line description, a white "Enter ↘" pill, and a tiny underlined "ENTER WITHOUT AUDIO" at the bottom.
- The site has a soundtrack. The gate makes entering feel like starting an experience.

**Hero (after entering)**
- A full-bleed **3D-rendered surreal architecture scene**: pale-pink plaster arches and doorways, a staircase descending into still, reflective water, pastel lavender sky through the openings, a pearlescent sphere on a ledge, and smooth boulders in the water. It feels like a dreamy, de Chirico-style space.
- Headline, centered: "A BRAND, DIGITAL & MOTION STUDIO" in tiny caps, then "*Creating* the" in a large **italic serif**, then "unexpected" in a large **heavy grotesk**. The two typefaces are mixed inside one phrase.
- Below it is a small white "View our work ↘" pill.
- Corners:
  - top-left: the "unseen studio" wordmark (sans + serif mix)
  - top-right: Index / Projects / Contact, plus a white circle holding two dots (the eyes again)
  - bottom-left: a dark "···" circle and an outlined "Our 2025 Wrapped" pill
  - bottom-center: "UNSEEN ⊕ WORLD", a toggle with a globe icon
  - bottom-right: ©2026

**Steal for Mourad:** an "enter" gate with audio (risky, but memorable), an architectural 3D space as the hero (very fitting for Robotics, since interiors after the skeleton are literally Mourad's domain), a serif-italic + grotesk headline mix, and an annual "Wrapped" page as a recurring marketing artifact.

---

## 15 — Locomotive
![Locomotive hero](screenshots/15-locomotive-hero.jpg)

**Signal:** typographic swagger. These people obviously build their own tools (they made Locomotive Scroll).

- Pure black with white type.
- **Hero animation (observed):** giant serif letterforms and arrow/loop glyphs ("M", "∞→", "←") **slice, glitch and morph horizontally** in strips, then resolve into a **huge geometric monogram**: two asterisk/star forms joined by an arch, which is the logo symbol at massive scale.
- Bottom-left lockup: a small boxed matrix reading "OPS | DES / DEV" (a mini table showing their three disciplines), then "Locomotive®" and "Digital-first Design Agency✳︎ᴸᴼᶜᴼ" in a **light condensed serif** at about 48px.
- The nav is minimal: "Locomotive®" plus a small monogram at top-left, "Work, Agency, Careers, Store" **written as a comma-separated sentence** in the center, and "Let's talk" at top-right.
- There's a "Store": they sell merch.

**Steal for Mourad:** the **OPS / DES / DEV box** maps to **LABS / STUDIO / ROBOTICS** as a tiny structural diagram in the logo lockup. Also take the nav written as a sentence, the monogram that animates in from glitching type, and the light condensed serif.

---

## 16 — Immersive Garden
![Immersive Garden hero](screenshots/16-immersive-garden-hero.jpg)

**Signal:** quiet luxury. A studio for luxury maisons (they made Cartier's Watches & Wonders site, Awwwards Site of the Month in Aug 2025).

- A flat warm light-gray canvas (`#E6E6E6`) with subtle paper or plaster noise.
- **Loader (observed):** a single horizontal line of text. On the left is a small "IG" monogram plus "IMMERSIVE GARDEN" in spaced micro-caps. In the middle is "Innovative digital experiences studio" in a light serif. On the right is a tiny counter that ticks up to "100".
- **Hero:** the same line stays in place while a **white bas-relief sculpture of flowers** (nasturtium-like blooms and leaves, as if carved in plaster or marble) reveals through an organic, torn-edge mask on the left. Monochrome and tactile, like a museum object.
- UI is minimal: "Menu" at top-right, "Scroll down" in gray to the right of the tagline, "See all projects ↘" at bottom-left, and a single dot at bottom-right.

**Steal for Mourad:** the **loader line that becomes the hero**, monochrome material renders (plaster, concrete, gypsum board, which are literally interior-construction materials) and extreme restraint. A plaster-relief look could be the Robotics arm's aesthetic.

---

## (text only) — Lando Norris, by OFF+BRAND · Awwwards Site of the Year 2025

No screenshot is saved for this entry because the hero is a real person's portrait. Technique notes only:
- An off-white canvas with faint **topographic contour lines** that drift across the background.
- A large centered portrait cut-out with a **wireframe helmet mesh overlaid** on the head, which likely assembles in as you move or scroll.
- A small logo at top center, a stacked wordmark at top-left, and a **lime "STORE" pill** plus an outlined menu square at top-right.
- A tiny "NEXT RACE" card at bottom-left with a track outline and race laurels, i.e. a live-data card.

**Steal for Mourad:** the wireframe-over-reality idea. For Robotics, a photo of a raw concrete interior with a **BIM wireframe of the finished room assembling over it** says exactly what Mourad Robotics does.

---

# C. Labs and product companies → Mourad Labs and the parent brand

## 03 — Linear
![Linear hero](screenshots/03-linear-hero.jpg)

**Signal:** the gold standard for "serious software company." Restraint plus a pixel-perfect product UI.

- A near-black background (`#08090A`) with a very subtle vertical gradient.
- Headline, left-aligned at about 64px: "The product development / system for teams and agents" in Inter Display-style medium weight, tight tracking, white.
- Subhead: one line in muted gray at about 15px, "Purpose-built for planning and building products. Designed for the AI era."
- At the far right, on the subhead's baseline, is a tiny "**New** Loops →" announcement link. No big banner, just a whisper.
- The nav is very small (about 13px gray): Product, Resources, Customers, Pricing, Now, Contact, then Log in and a white "Sign up" pill.
- **Product screenshot as hero art:** a full-width rounded app window (1px border, slightly lighter panel) showing the real Linear UI. A sidebar (Pulse, Inbox, My Issues, Reviews, Initiatives, Projects), an issue "Faster app launch" with an activity log, and a floating agent panel at bottom-right ("Linear · Opus 5.5", a chat bubble "Fix the dimmed ride rows…", "Worked for 10 sec"). The UI is so polished it works as the marketing.

**Steal for Mourad Labs:** if Labs ships tools, show the **real UI, crisply rendered and slightly cropped**, as the hero. Small text, tight tracking, and one muted gray for everything secondary.

---

## 07 — Anthropic
![Anthropic hero](screenshots/07-anthropic-hero.jpg)

**Signal:** a research lab that feels humanist and literary, not "techy". Trust through calm.

- A warm off-white or ivory background (`#F5F4EE`).
- The nav is a row of small **rounded pill buttons** with soft gray fills: News, Research⌄, Policy⌄, Commitments⌄ on the left; a centered "ANTHROP\C" wordmark (with the backslash as the "I"); Company⌄, Try Claude⌄, search and menu on the right.
- **Headline as a paragraph:** "**AI research and products that put safety at the frontier.**" is set in bold sans and runs straight into a serif continuation, "AI will have a vast impact on the world. Anthropic is a public benefit corporation dedicated to…". It's one flowing statement at about 26px, mixing sans-bold for the claim with serif for the explanation.
- Below is a full-width rounded media block: a **soft, grainy, film-like sky with clouds**, with a small frosted play button. Analog warmth instead of sci-fi.

**Steal for the Mourad parent site:** the sans-bold claim running into a serif explanation in **one sentence**, warm paper tones, and grainy analog imagery. This is the "we think deeply" register, ideal for a holding company page.

---

## 08 — Vercel
![Vercel hero](screenshots/08-vercel-hero.jpg)

**Signal:** iconic brand mark as the hero. Absolute confidence.

- Pure black.
- In the center is the **Vercel triangle**, a black triangle backlit by a soft white glow, like an eclipse or a monolith with light bleeding from behind. The glow has fine film grain.
- Headline at left-center: "Agentic / Infrastructure" in a white grotesk at about 56px, with a white "Deploy now" pill and a dark outlined "Talk to sales" pill below it.
- At right-center, three short stacked lines: "For coding agents / To ship apps and agents / Automated by agents". A rhythmic triad instead of a paragraph.
- The bottom strip is a logo bar in white monochrome: Meta, DoorDash, OpenAI, SpaceX, The Weather Company, Polymarket.
- The nav is minimal: the triangle, Products⌄, Resources⌄, Enterprise, Pricing, then Get a Demo, Log In and a white Sign Up.

**Steal for Mourad:** **the logo as the light source.** If the Mourad mark is strong, backlight it the way Vercel does. Also take the three-line triad, which could literally be "Labs explore / Studio delivers / Robotics builds."

---

## 09 — Teenage Engineering
![Teenage Engineering hero](screenshots/09-teenage-engineering-hero.jpg)

**Signal:** the definitive hardware-lab aesthetic. Industrial design nerds who are also graphic designers.

- A black background.
- **Iconographic nav:** each section has a **line-drawn pictogram** plus a title plus three tiny sub-links:
  - products: a 4-leaf clover icon, then instruments, audio, designs
  - store: a bag outline, then visit store, cart & checkout, deals
  - latest: an empty square, then newsletter, instagram, now
  - finder: a complex geometric glyph with a magnifier, then guides & downloads, support, search
- A tiny block of Japanese text, and the "TE" logo drawn as interlocking outline shapes at top-right.
- Product typography in the center: "EP/ **BC** / BROADCAST / SERIES™" separated by hairline rules, then "PROFESSIONAL / CD PLAYER" with tiny Japanese "コンパクトディスク" and "44.1 KHZ USB-C 2.0" spec text set beside it. Spec sheet as typography.
- Below is a **studio render of the product**: a silver-gray CD player with a spinning disc, red LED segment displays, rubberized buttons and an orange accent key, shot from a low dramatic angle and cropped by the viewport.

**Steal for Mourad Labs (hardware):** **spec sheets as typography**, pictogram navigation, bilingual micro-text (Arabic plus English would be the natural Mourad equivalent), and product renders cropped big. Labs' hardware experiments should look like this.

---

## 14 — Cursor
![Cursor hero](screenshots/14-cursor-hero.jpg)

**Signal:** "the tool real builders use." The product demo sits on a fine-art backdrop.

- A dark charcoal page.
- The headline is short and left-aligned at about 28px: "Cursor is your coding agent for / building ambitious software." It's deliberately small.
- Two pills: a white "Download for Windows ↓" (OS-detected) and a dark "Request a demo →".
- **Signature move:** a wide rounded panel containing an **impressionist landscape painting** (muted greens, golds and grays, a Hudson River School / Barbizon mood), with the **real Cursor app window floating over it**. The window shows an agent sidebar ("Ready for review 5": Build Landing Page, Plan Mission Control, PyTorch MNIST Experiments…), a chat thread, a "feature-prd.md" document pane with a "Build" button, and a "Cursor CLI" terminal window overlapping in front.
- Old-master painting plus dense modern UI equals "craft" and "tool" at once.

**Steal for Mourad:** put product UI or robot telemetry **over a classical or architectural painting or photo**. For Studio case studies, put client-work UI over textured art backgrounds, not flat gradients.

---

## 17 — Raycast
![Raycast hero](screenshots/17-raycast-hero.jpg)

**Signal:** a beloved developer tool with obsessive polish.

- Near-black, with the nav inside a **floating rounded bar** (a 1px border with a slightly lighter fill) that is inset from the edges.
- **Hero visual (observed animating in):** big **diagonal glossy red bars** (their logo's stripes as 3D glass slabs) slide in at 45°, with soft glows, dark gaps between the slabs and motion-blurred edges. It starts as a small red ember and expands to fill the hero.
- Headline, centered: "Your shortcut to / everything." in a bold white grotesk at about 56px.
- Subhead: two lines in light gray.
- Bottom: a "Download for Windows" button (OS-aware), with tiny monospace "Windows 10+ (x64 or ARM64)" and "Install via WinGet" lines below it.

**Steal for Mourad:** **extrude the logo into a 3D material and animate it in** (Raycast's stripes, Vercel's triangle, Active Theory's ring). The pattern: a logo-as-hero-object built from one signature material.

---

## 18 — Ink & Switch
![Ink & Switch hero](screenshots/18-ink-and-switch-hero.jpg)

**Signal:** a respected independent research lab. Playful, rigorous and technical. **The closest reference for Mourad Labs.**

- Pure black, white line art only.
- The hero is **"Tenfold"**: a 10th-anniversary interactive art piece. **Each letter of "INK & SWITCH" is a different generative or interactive experiment**, drawn in white strokes:
  - **I** as a wireframe hyperboloid
  - **N** as a stack of coiled rings
  - **K** as zig-zag parallel lines
  - **&** as a circuit diagram (resistor, logic gate, wires)
  - a spherical wireframe orbit, a diamond grid mesh and a starburst
  - **S** as a hand-drawn stroke
  - **W** as a pixel-grid letter
  - **I** as a mushroom/lamp shape
  - **T** as a crossed box
  - **C** as an arcade "INSERT COIN / PRESS C" high-score screen
  - **H** as an oscilloscope waveform
- Between the rows, "I N K & S W I T C H" in spaced mono over a row of zeros (like a counter or score display).
- On the right, a narrow text column: "Ink & Switch is ten this year. We designed this interactive art piece with help from our friends… Play with it! Click/drag everywhere. We call it **Tenfold**: ten letters, ten years. We built it with technology from our research." It links to "the story", "the playground" and "Wear it" (merch).

**Steal for Mourad Labs:** **the wordmark as a playground.** "MOURAD LABS" is nine letters, so each letter could be a live experiment (a shader, a physics sim, a robot-arm IK demo, a waveform from an algo-trading feed…). It shows range and skill in one screen, and it's shareable.

---

# D. Robotics → Mourad Robotics

## 10 — Figure
![Figure hero](screenshots/10-figure-hero.jpg)

**Signal:** "the future is here, and it's beautifully made."

- A **full-bleed, extreme close-up studio photo** of the Figure 03 humanoid's neck and torso joint. The head and body are covered in a soft **light-gray knit fabric**, the joint is glossy black, and the lighting is soft and diffuse against a white backdrop. Fashion-campaign photography applied to a robot.
- The logo, top-left, is a tiny pixel/step glyph.
- The nav is small and white with tracked caps: FIGURE 03, HELIX, INDEX, NEWS, CAREERS, COMPANY.
- Bottom-left: "THE FUTURE OF HOME HELP IS HERE" in white wide caps at about 22px, then "Figure 03 is a general purpose humanoid robot for every day."
- Bottom-right: an outlined "Full Video ↗" button.

**Steal for Mourad Robotics:** shoot the robot like a luxury product. **Macro detail shots** (end effector, sensor head, joint), soft light and material close-ups. No exploded CAD and no stock construction photos.

---

## 11 — 1X (NEO)
![1X hero](screenshots/11-1x-hero.jpg)

**Signal:** warm, domestic, humane robotics. It feels like a design object, not a machine.

- A warm off-white background (`#F1F0EC`).
- **Three NEO robots in profile**, lined up and overlapping slightly, wearing gray-blue, beige and charcoal **knit bodysuits**. Their heads are smooth fabric ovals with a **single glowing white ring** as the face. Their lower bodies fade into the background with a soft gradient mask.
- At left-middle: "**NEO** Home Robot", with "NEO" in near-black and "Home Robot" in mid-gray, in a large light grotesk at about 40px.
- At right-middle: "$200 Deposit" and a dark "Order" pill.
- The nav is tiny gray tracked caps, centered: NEO, AI, FACTORY, STORIES, CAREERS, ABOUT. The "1X" logo is at left and "ORDER" at right.

**Steal for Mourad Robotics:** **colorway lineups** (if there are multiple robot variants or modules), the gradient fade at the bottom so products float, and a two-tone headline (black name, gray descriptor). The overall effect is calm, not "heavy industry."

---

## 13 — Physical Intelligence (π)
![Physical Intelligence home](screenshots/13-physical-intelligence-home.jpg)

**Signal:** "we're so far ahead we don't need a designed website." An anti-design research log that commands respect through substance.

- A white or off-white page with **no imagery at all**, and everything in the left half of the screen.
- Title: "Physical Intelligence (π)" in a classic book serif at about 22px.
- Nav: underlined monospace links (Home, Research, Join Us).
- A monospace intro paragraph, then "Build with the Pi API. Join the waitlist →".
- **The main content is a vertical timeline of research posts.** Each post is a bordered card with a title in bold mono, a date at right, and a two-line abstract. Examples: "Frontier Models for Every Robot – October 13, 2026", "π₀.₇: a Steerable Model with Emergent Capabilities", "VLAs with Long and Short-Term Memory", "Moravec's Paradox and the Robot Olympics"…
- Black square bullets on a left rail. One card is highlighted with a heavier drop-shadow border.

**Steal for Mourad Labs and Robotics:** a **dated research/build log** as a first-class page. Every experiment, open-source release and robot milestone gets a card. Over time it becomes the strongest proof that Mourad actually ships. Pair it with the flashy hero so the substance sits behind the spectacle.

---

## 19 — Bedrock Robotics
![Bedrock Robotics hero](screenshots/19-bedrock-robotics-hero.jpg)

**Signal:** construction autonomy that looks like a premium tech brand. **The most direct genre reference for Mourad Robotics.**

- A **full-bleed documentary video** (likely autoplaying) of a real jobsite: a CAT excavator bucket dumping soil in a cloud of dust, two workers from behind in hard hats and hi-vis vests (one vest printed "BEDROCK"), and a dump truck at right. The grading is overcast, desaturated and cinematic.
- The tagline at top center is small: "Advanced Autonomy for the Built World".
- The logo, top-left, is a small white chevron/mountain glyph. "↓ Menu" is at top-right.
- **A giant custom "BEDROCK" wordmark** spans the whole bottom edge, white, geometric and squared-off, with letters cropped by the viewport. It reads like stenciled heavy-equipment lettering.

**Steal for Mourad Robotics:** a real jobsite with a cinematic grade, and a **giant edge-to-edge wordmark** ("ROBOTICS", or the robot's name) bleeding off the bottom. Show real people beside the machine, so it reads as "we augment crews."

---

## 12 — Dusty Robotics (domain peer, partly a cautionary example)
![Dusty Robotics hero](screenshots/12-dusty-robotics-hero.jpg)

**Why it's here:** it's the closest direct peer (a layout robot that prints BIM drawings onto jobsite floors). It shows the genre's current baseline, which Mourad should beat on design.

- A full-bleed dark-overlay photo of the orange-and-gray Dusty robot on a concrete slab, with its **printed layout lines** visible on the floor (dimensions like "12'×12'", "TOP: 11'-5"").
- Headline, left: "It's Not Layout, / It's a Language" in a bold white geometric sans (Poppins-like), with a short orange rule below.
- Subhead: "Print digital models directly on the jobsite floor…"
- An orange "Contact us" button, and an orange "Let's Talk" button in the nav.
- The nav is conventional: Solutions⌄, Dusty Platform, Learn⌄, For Customers⌄, Pricing.
- A white logo strip below shows customers: Southland, Turner, Skanska, PARIC, DPR…

**What works:** the floor printing itself is a gorgeous visual (lines on concrete), and the general-contractor logo strip is strong proof.
**What to beat:** template typography, a generic dark overlay and a standard B2B nav. Take the "lines on concrete" motif and render it with the craft of Locomotive or Immersive Garden.

---

# E. Synthesis: patterns and what to steal for Mourad

## Patterns that create the "these people must be good" reaction
1. **The hero is the work, not a description of it.** Active Theory, basement, Ink & Switch and Unseen all show a live, crafted piece instead of a headline that claims craft.
2. **Logo as a 3D hero object in one signature material:** Vercel's backlit triangle, Raycast's red glass slabs, Active Theory's chrome ring, Locomotive's giant monogram.
3. **Extreme restraint in the UI chrome.** Navs are 11–14px, often only 2–5 items, sometimes written as a sentence. Confidence is quiet.
4. **Serif + sans (or + mono) pairing:** FluxEdit, Unseen, Anthropic and Locomotive. An editorial serif signals thinking. Mono or grotesk signals engineering.
5. **Proof appears early:** basement's client wall, Vercel's and Dusty's logo strips, FluxEdit's stats, and Physical Intelligence's research timeline.
6. **Real product UI or real hardware, shot or rendered beautifully:** Linear, Cursor, Figure, 1X, Teenage Engineering.
7. **Material and texture:** fluted glass (Pelmatech), striations (FluxEdit), dithering (basement), plaster relief (Immersive Garden), film grain (Anthropic, Vercel). Flat gradients look cheap next to these.
8. **One tiny bit of play:** basement's HUMAN/MACHINE toggle, Unseen's googly eyes, "● Online³", Ink & Switch's arcade "C".

## A proposed direction for Mourad (to react to, not final)
- **Parent page (Mourad):** a warm-paper or near-black canvas, a serif + mono pairing (FluxEdit, Anthropic), and the Mourad mark as a **backlit 3D object** (the Vercel/Raycast pattern).
  - Below it, a **three-card row**, one card per arm (the FluxEdit bottom-card pattern), each peeking up with its own material.
  - A **LABS / STUDIO / ROBOTICS** mini-matrix in the logo lockup (Locomotive's OPS/DES/DEV box).
- **Mourad Labs:** the **wordmark-as-playground** idea (Ink & Switch), a **dated build log** (Physical Intelligence), and spec-sheet typography plus cropped product renders for hardware (Teenage Engineering). Accent: one electric color.
- **Mourad Studio:** a hero that is a live crafted scene (basement, Active Theory), a **client wall** as soon as logos exist, and case studies with product UI over textured art (Cursor).
- **Mourad Robotics:** an interior shell (raw concrete, studs, gypsum board) with a **BIM wireframe of the finished room assembling over it** (the wireframe idea from the Lando Norris site), **lines-on-concrete** motifs (Dusty) rendered with plaster and concrete materiality (Immersive Garden), macro hardware photography (Figure), and a giant edge-to-edge wordmark (Bedrock). **Fluted glass** (Pelmatech) doubles as a stud-wall pattern.
- **Shared system:** one accent color per arm, one neutral, one serif, one mono. An auto-cycling progress rail (Pelmatech) or carousel arrows (FluxEdit) to move between the arms on the homepage.

## Pitfalls to avoid
- Placeholder data that doesn't make sense (Pelmatech's "14:00 AM"). Every number on the page must be real.
- Stats you can't back up. FluxEdit-style metrics work only when they're true.
- Template B2B layouts in the robotics space (Dusty). This is exactly where Mourad can stand out.
- Heavy WebGL with no fallback. Several studio sites take 8–15 seconds to resolve, so Mourad needs a fast first paint with the spectacle layered on top.

---

### Sources
- Live sites captured: linear.app, basement.studio, activetheory.net, unseen.co, anthropic.com, vercel.com, teenage.engineering, figure.ai, 1x.tech, dustyrobotics.com, pi.website (physicalintelligence.company), cursor.com, locomotive.ca, immersive-g.com, raycast.com, inkandswitch.com, bedrockrobotics.com, landonorris.com
- Award context: Awwwards listings (Lando Norris / OFF+BRAND, Site of the Year 2025; Unseen Studio 2025 Wrapped, Site of the Day, 24 Mar 2026; Immersive Garden Cartier Watches & Wonders 2025, Site of the Month, Aug 2025)
- Tried but couldn't load in the capture browser: lusion.co, canvas.build (a drywall-finishing robot and a strong Robotics peer, worth checking manually), and nothing.tech (homepage was a Black Friday promo with a consent wall)
