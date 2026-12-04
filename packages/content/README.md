# @mourad/content

Dated items from the arm sites ("Latest from all three") and open roles, as MDX files with
frontmatter, validated by zod at build time. Server-only (reads the file system).

- `items/*.mdx`: `arm` (labs | studio; Robotics is part of Labs), `title`, `date` (YYYY-MM-DD), `summary`, `href` (absolute URL).
- `roles/*.mdx`: `arm`, `title`, `slug`, `summary`, `location`, `type`, `apply` (a `mailto:` link or a `/contact` path).

Both folders are empty on purpose: there is nothing real to list yet. Never add a stand-in item,
not even in development. The tests use `test/__fixtures__/` only.
