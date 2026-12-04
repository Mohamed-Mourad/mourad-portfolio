# @mourad/content

Dated items from the arm sites ("Latest from all three") and open roles, as MDX files with
frontmatter, validated by zod at build time. Server-only (reads the file system).

- `items/*.mdx`: `arm` (labs | studio | robotics), `title`, `date` (YYYY-MM-DD), `summary`, `href` (absolute URL).
- `news/*.mdx`: `arm`, `kind` (Release | Open source | Case study | Concept | Experiment | Write-up), `title`, `date` (YYYY-MM-DD), `summary`, `href` (absolute URL), and `tiles`: its preview, 3 to 5 tiles as one line of JSON, the first an image. An image tile is `{"kind":"image","image":"/news/x.png","alt":"…","brief":"what it must show"}` (`image` optional until it exists); a feature tile is `{"kind":"feature","text":"…"}` (at most 90 characters).
- `roles/*.mdx`: `arm`, `title`, `slug`, `summary`, `location`, `type`, `apply` (a `mailto:` link or a `/contact` path).

Both folders are empty on purpose: there is nothing real to list yet. Never add a stand-in item,
not even in development. The tests use `test/__fixtures__/` only.

**Preview placeholders** (founder decision, 3 Dec 2026): with `MOURAD_PREVIEW_PLACEHOLDERS=1`, preview
builds fill News from `placeholders/news.ts`, marked `placeholder: true`. A production build with the
switch on fails, and a placeholder reaching a production render throws (`src/preview.ts`). The real
folders stay empty until there is something real.
