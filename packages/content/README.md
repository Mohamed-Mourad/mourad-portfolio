# @mourad/content

Dated items from the arm sites ("Latest from all three") and open roles, as MDX files with
frontmatter, validated by zod at build time. Server-only (reads the file system).

- `items/*.mdx`: `arm` (labs | studio; Robotics is part of Labs), `title`, `date` (YYYY-MM-DD), `summary`, `href` (absolute URL).
- `roles/*.mdx`: `arm`, `title`, `slug`, `summary`, `location`, `type`, `apply` (a `mailto:` link or a `/contact` path).

- `news/*.mdx`: the home page's News (`docs/design/mourad-com/16-home-v2.md`, 4.1). `arm`, `kind`, `title`, `date` (the day the project began), `summary`, `href` (`/work/<slug>`), and `tiles` as one line of JSON (3 to 5, the first an image). The body is the project's article. Its briefs are in `docs/news/sources/`, and its images in `apps/mourad/public/news/<slug>/`. Every claim is sourced, and the sources are listed in a comment at the end of each file.

`items/` and `roles/` are empty on purpose: there is nothing real to list yet. Never add a stand-in item,
not even in development. Placeholders live only in `placeholders/` and show only in preview builds.
The tests use `test/__fixtures__/` and temporary folders.
