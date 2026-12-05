# 20 · /work/<slug>: a project's page

Status: planned 5 Dec 2026, for the founder's review before it is built. Direction pinned; `seed: none (pinned)`. Layout: the compact masthead and the footer, like the other inner pages (14-other-pages.md).

**Job:** let someone who pointed at a project in News read what it is, see it properly, and act: hire Studio, or follow the Labs work.

**Why now:** News already links its rows to `/work/<slug>` (16-home-v2.md, "Real items"), and none of those pages exists. Every row on the home page is a 404 until this ships.

**What it starts from:**
- Five real items in `packages/content/news/`: Dawy Pharmacy ERP and Gahez (Studio), and Design Spec, Wasit, and walkforward and leakproof (Labs).
- Each is an MDX file. Its frontmatter is News's (arm, kind, title, start date, summary, href, 3 to 5 tiles).
- Its body is a 700 to 1,000 word article in four `##` sections:
  - "The problem" or "What it is"
  - "What we built"
  - "How it works"
  - "Where it stands"
- Each body ends with a hidden `{/* Sources: … */}` comment.
- The tiles' images are 2× captures in `apps/mourad/public/news/<slug>/`, each with an engraved twin (`.engraved.avif` and `.webp`, spec 16 section 3).
- The Studio plan's case study rules (03-studio.mourad.com.md):
  - The product UI is shown over a textured background, never a flat gradient.
  - The page covers the problem, what we built, outcomes with real numbers only, the stack, the timeline and our role.
  - A client is named only with written permission.

## 1. The page, top to bottom (≥ 1024 px)

```
[compact masthead]

● Studio · Case study · Started Oct 2026                    (mono, Soft Ink)
Gahez                                                       (h1, Instrument Serif)
Pickup ordering for Egypt: order and prepay in the app,     (standfirst, Geist 1.25rem)
then collect it ready at the counter or curb.

┌──────────────────────────────────────────────────────────────────────────┐
│ ░░░░░░░░ the lead image's own engraving, as the plate's texture ░░░░░░░░ │
│ ░░░┌──────────────────────────────────────────────────────────────┐░░░░ │
│ ░░░│  the lead screenshot, developing from its engraving on view   │░░░░ │
│ ░░░└──────────────────────────────────────────────────────────────┘░░░░ │
└──────────────────────────────────────────────────────────────────────────┘

 On this page          │ ## What it is
 ┃ What it is          │ body …
 │ What we built       │ ── • Feature ─────────────────────────────────────
 │ How it works        │ "Order and prepay from your phone; the café has it ready when you arrive."
 │ Where it stands     │ ## What we built
 (sticky)              │ body …
                       │ [figure] [figure]      the other tiles, captioned
                       │ ## How it works …   ## Where it stands …

 Facts: Arm · Kind · Started · Status · Stack · Links

 [ START A PROJECT ┆ → ]           (Studio)  or  [ SEE THE CODE ┆ ↗ ]   (Labs, when public)

 More work
 Nov 2026   Design Spec            ● Labs    →
 Oct 2026   Wasit                  ● Labs    →
```

### 1.1 The header
- **Meta line:** the arm's 6 px dot and name, the kind, and "Started {Mon YYYY}", in Geist Mono 0.8125rem, Soft Ink. The date reads the same as News's caption ("Started" first, as 16-home-v2 requires).
- **`h1`:** the title, in Instrument Serif at the About page's statement size (`clamp(2.5rem, 1.6rem + 3vw, 4.5rem)`), with `translate="no"` (product names).
- **Standfirst:** the `summary`, in Geist 1.25rem/1.5, Soft Ink, at most 40ch.
- **Grid:** columns 1–9. Nothing at the right: the lead plate below carries the width.

### 1.2 The lead plate
The Studio rule wants product UI "over a textured background, never a flat gradient". The site's own texture is the engraving, so the plate uses the image's own.
- **The plate** is full measure, at the first tile image's aspect. Its ground is `--bg-1`.
- **The texture:** the image's engraving covers the plate (`object-fit: cover`), at 30% opacity, a little larger than the screenshot, so the bars run out past its edges.
- **The screenshot** sits inset over it (8% of the width on each side, centred), with the hero card's 1 px top highlight.
- **On first view** the screenshot develops from its engraving once, as News's tiles do on attention. This is opacity only: 400 ms on `--ease-out`, starting when the plate is 40% in view.
  - It uses the existing `data-light-once` mechanism (Reveals.tsx sets `data-lit`), so it needs no new script.
  - Reduced motion, Stop motion or no JavaScript: the real screenshot shows from the first paint, with the texture behind it.
- **Performance:** the lead image is the page's LCP: `fetchpriority="high"`, no lazy loading, AVIF with a WebP fallback, and real width and height.

### 1.3 The article
- **Measure:** the body is in columns 4–10 (about 64ch), in Geist 1.0625rem/1.65, Warm Paper Ink. Paragraphs are 1.25em apart.
- **`h2`s** are Instrument Serif 1.75rem, 2.5em above and 0.6em below, each with an `id` from its text for the contents list.
- **Lists:** Geist, a 6 px square marker in Soft Ink (the cell, not a bullet dot), 0.5em between items.
- **Bold** stays bold. **Links** underline, with ↗ for external ones (the CTA rules).
- **The hidden sources comment is never rendered**, because MDX drops `{/* */}` comments. It stays in the file as the audit trail.
- **Placeholders:** any `{/* PLACEHOLDER */}` marker and `data-placeholder` in a body work as everywhere else (the PlaceholderBadge in development).

### 1.4 "On this page": the commission rail, turned
- **Placement:** columns 1–3, sticky at 96 px from the top. It is a `nav` labelled "On this page", listing the article's `h2`s.
- **The rail runs down its left:** one segment per section, exactly the commission rail's phone form (a 1 px guide, and the segment lit for the current section).
- **The lit segment takes the arm's color** (Studio orange, Labs blue), with the rail's own treatment: 1 px lines and a 12% fill. The current section's name turns Warm Paper Ink. A link to it gets `aria-current="location"`.
- **What lights it:** the section whose heading most recently passed 30% of the viewport, tracked with one IntersectionObserver. This is the page's only new client script, a few hundred bytes.
- **Below 1024 px** there is no contents list: four sections need none.

### 1.5 The feature line
- The item's feature tile (its one sentence of at most 90 characters) is set once, after the first section, as a pull line: a small "• Feature" label in Geist Mono, then the sentence in Instrument Serif 2rem, at full measure of the body column.
- An item without a feature tile has no pull line.

### 1.6 The other images
- The item's other image tiles are shown as figures, at the size they were captured for. Each has a caption: its `brief` ("Merchant counter board"), in Geist Mono 0.8125rem, Soft Ink.
- **Placement:**
  - **By default** they come after the "What we built" section, as a grid in the body column widened to columns 2–11: two across, with a wide image spanning both.
  - **An article may place a figure itself** with an MDX component, `<Shot n={2} />` (the tile's index), and then the default skips that tile. This is for later edits, and none is needed to ship.
- **Each figure** is a smaller plate on the same pattern as the lead: its engraving as the texture, the screenshot over it, developing once at 40% in view.
- **Arabic (RTL) captures** are images like any other. Their `alt` is English and says the screen is in Arabic, as the frontmatter already does.

### 1.7 Facts
- A definition list under the article, in the body column, in Geist Mono 0.8125rem.
- **Rows:** Arm, Kind, Started, then **Status**, **Stack** and **Links**, the three optional fields in section 3.
- **A row with no value doesn't render.** Nothing is filled in: no numbers or outcomes that aren't in the item.

### 1.8 The one primary action
- **Studio items:** "Start a project →", the site's primary button with Studio's squares, to `/contact` (Studio route). The expanding form lives on the home page; this page links to the form page instead of repeating it.
- **Labs items:** the item's public repository, if it has one: "See the code ↗" (Design Spec's repository is public). Otherwise there is no primary button, just the secondary "Get in touch".
- **On whether to repeat the form here:** the home page's growing form is one moment. Repeating it here would make it a component the page carries for every project, so it isn't, for now (see open questions).

### 1.9 More work
- **The list:** up to three other real items, newest first, skipping this one, as rows like News's index: started month, title (Instrument Serif 1.75rem, Soft Ink, lit on hover), the arm's dot and name, and →.
- **No preview bento here:** the rows are enough.
- **"See all work →"** isn't built (16-home-v2 says the founder decides where it goes).

### 1.10 Below 1024 px
- **One column.** The meta line, `h1` and standfirst, then the lead plate full-bleed (edge to edge, like the cutaway on phones).
- The article in the page measure, the figures one per row, then the facts, the action and More work.
- No contents list.
- **Phones (< 700 px):** the plate's texture margin shrinks to 4%, so the screenshot keeps its size.

## 2. Moving between News and a project

### The title carries over
- A shared-element View Transition on the title: the News row's title and this page's `h1` share a name (`work-title-<slug>`), so the title moves and grows into place while the rest of the page cross-fades.
- The masthead already holds through view transitions (Masthead.tsx).
- With reduced motion, the transition is skipped: the browser's view transition respects a reduced-motion rule set in CSS.
- **Built with the `react-view-transitions` skill**, the CLAUDE.md stage for route transitions.

### Images don't fly
- The bento's tile and the lead plate have different shapes and crops. A morph between them would stretch. They cross-fade with the page.

### Back to News
- On Back, the browser restores the scroll position, and the title transitions back into its row.

## 3. Content and code

### The content package (`@mourad/content`)
- **`work()`:** every real News item whose `href` is `/work/<slug>`, with its `slug` from the path. Placeholder items never get a page; their `href`s are external.
- **`workItem(slug)`:** the item and its MDX body, the source after the frontmatter. It throws at build time for a slug that doesn't exist.
- **Three optional frontmatter fields on `NewsItem`,** each shown only when present:
  - `status`: one line, for example "Working prototype" or "In development". It must say what the article's "Where it stands" says.
  - `stack`: a short list, as one line of JSON, like `tiles`.
  - `links`: a list of `{ "label", "href" }`, for public repositories or live products. They render with ↗.
- **Tests:** a fixture item with a body, its slug, the optional fields absent and present, and an unknown slug.

### Rendering the body
- **At build time, on the server:** the MDX is compiled to static HTML (`@mdx-js/mdx`'s `evaluate` in a server component, or `next-mdx-remote`'s RSC `compileMDX`). It sends no JavaScript to the reader.
- **Check the current stable version of each when installing** (CLAUDE.md).
- **Components map:** `h2` with an id, `p`, `ul`/`ol`/`li`, `strong`, `em`, `a` (↗ when external), `code`, and `Shot`.
- **Nothing else renders.** Raw HTML in a body is not allowed: MDX's JSX is limited to the components given.

### The route
- `app/(pages)/work/[slug]/page.tsx`, with `generateStaticParams` from `work()` and `dynamicParams = false`.
- Every project page is static HTML at build time, and any other slug is a real 404.

### Metadata
- **Title:** "{title} · Mourad". **Description:** the summary. **Canonical:** `/work/<slug>`.
- **The share image:** the existing `_og/template.tsx`, with the title, the arm's dot and name, and "Started {Mon YYYY}".
- **Sitemap:** every `/work/<slug>` added to `sitemap.ts`.
- **JSON-LD:** `CreativeWork`, with name, description, `dateCreated` (the start date) and author Mourad. No ratings or numbers.

### Files
- `app/(pages)/work/[slug]/page.tsx`, `work.module.css`
- `app/_work/Article.tsx` (the MDX components)
- `app/_work/Plate.tsx` (the textured plate, used for the lead and the figures)
- `app/_work/Contents.tsx` (the client island)
- `app/_work/MoreWork.tsx`
- The content package changes (section 3)
- `sitemap.ts`
- Plus the `ViewTransition` name on News's row title (`_news/News.tsx`)

## 4. Accessibility
- **Headings:** one `h1`; the article's `h2`s; "More work" is an `h2`; the facts are a `dl`.
- **The contents `nav`:** `aria-label="On this page"`, with `aria-current="location"` on the current section. Its links move focus to their heading (`tabindex="-1"` on the `h2`s).
- **Images:** every image's `alt` is its tile's. The engraving is decorative (`alt=""`, `aria-hidden`). Captions are `figcaption`s.
- **Colour:** contrast meets WCAG AA; Soft Ink on `--bg-0` is above 7:1. The lit rail segment is not the only signal: the name also turns Warm Paper Ink and carries `aria-current`.
- **Without JavaScript:** everything shows, with the real images and no contents highlight.
- **Forced colours:** the plates' texture is hidden, and the screenshot keeps a 1 px `CanvasText` frame.

## 5. Performance
- The page is static HTML and CSS.
- **The client JavaScript is the contents island and the reveals the site already loads:** well under the 200 KB budget, with no WebGL.
- **LCP** is the lead screenshot: under 2.0 s on a mid-range phone over 4G. Its AVIF is preloaded by Next's image priority, or by a `<link rel="preload">` for a plain `<picture>`.
- **The figures load lazily.** Engravings are small (bars on a dark ground compress well); check each `.engraved.avif` is under about 60 KB.

## 6. Build order
1. **Content:** the optional fields, `work()`, `workItem()`, and tests. Fill `status`, `stack` and `links` for the five items from their articles and source files. Nothing new is invented, and a field left unclear is left out.
2. **The route** with the header, the article and the facts, rendered statically. At this point News's links stop being 404s.
3. **The plates:** the lead and the figures, with the develop on view.
4. **Contents:** the rail, then **More work** and the action.
5. **The title's view transition** from News.
6. **Metadata,** the share image, the sitemap and JSON-LD.
7. **Checks:**
   - 390, 768, 1024 and 1440 px.
   - Keyboard through the contents list.
   - Reduced motion, Stop motion and no JavaScript.
   - Lighthouse on a mid-range phone profile.
   - The review gates (review-animations, web-design-guidelines, Impeccable critique, audit and polish).
   - Then an "As built" section here.

## 7. For the founder to decide
1. **Labs items without a public repository:** no primary button, or one to `/contact`'s Labs route ("Talk about Labs")? The plan shows none.
2. **The facts' new fields** (status, stack, links): add them? Without them the facts are just arm, kind and started, which the header already says. The block would then go.
3. **The brief form here:** link Studio pages to `/contact` (the plan), or carry the growing form to every Studio project page?
4. **Who owns Dawy and Gahez?** They're filed as Studio case studies, and News's spec says both began as Labs explorations. If they're your own products, the pages say "our product" and need no client's permission. If a client is involved, the Studio rule applies: no name or identifying visuals without written permission.

## 8. As built (5 Dec 2026)

**The founder's answers:** "proceed with it", so the plan's defaults stand:
- Labs items without public code get the secondary "Get in touch".
- The facts fields are added.
- Studio pages link to `/contact`.
- Dawy and Gahez read as their articles already say.

**Files.**
- `app/(pages)/work/[slug]/page.tsx` and `opengraph-image.tsx`
- `app/_work/article.tsx` (the MDX sections, `idOf`, `webpSize`)
- `app/_work/Plate.tsx`, `app/_work/Contents.tsx` (the only client island), `app/_work/work.module.css`
- `@mourad/content`'s `work()`, `workItem()` and `readEntries()`, with tests in `test/work.test.ts`
- `@mdx-js/mdx` 3.1.1 in `@mourad/web`

**How the article renders.** The body is split at its `##` headings, and each section's MDX is evaluated on the server at build time. The page places the feature line after the first section and the gallery after "What we built". `<Shot n={k} />` works in a body, and takes that tile out of the gallery.

**Facts filled from each article's own words.**

| Item | Status | Links |
| --- | --- | --- |
| Dawy | Pilot | none |
| Design Spec | Working prototype | none: its public repository's URL isn't in the article or the sources, so it has no "See the code" yet |
| Gahez | Live | gahez.eat (the founder's fact) |
| walkforward and leakproof | Concept and design prototype | none |
| Wasit | Working prototype | none |

The stacks are only the technologies each article names.

**Changed from the plan.**
- The body text is Soft Ink, not Warm Paper Ink, matching /privacy's long-form reading. Bold, headings and links are Warm Paper Ink.
- The figures' grid stays in the article's columns (4–11) instead of widening to 2–11, so the images line up with the text.

**Fixed on the way.**
- **Dawy's sources comment** held a path with `/*/` (`services/*/go.mod`). That ends an MDX comment early, so the file didn't compile. The path now reads `services/<each>/go.mod`.
- **The masthead overflowed on phones** narrower than about 410 px on every inner page, since the square Contact button is wider than the pill was. Below 480 px the compact button now drops its rule and sign, and the masthead's column gap is 16 px.

**Checked.**
- Five static pages, and an unknown slug is a 404.
- Client navigation from News's rows, which is what lets the title's view transition run.
- The contents rail follows the scroll. Keyboard Enter on an entry focuses its heading.
- Reduced motion and no JavaScript show the real images.
- Layout at 1440, 1024, 390 and 360 px.
- The review gates have not run yet.
