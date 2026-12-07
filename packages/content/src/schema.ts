import { z } from "zod";

export const Arm = z.enum(["labs", "studio"]);
export type Arm = z.infer<typeof Arm>;

/** One dated item from an arm site (Latest from both arms). */
export const Item = z.object({
  arm: Arm,
  title: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
  summary: z.string().min(1),
  href: z.url(),
});
export type Item = z.infer<typeof Item>;

/** What kind of work a news item is. */
export const NewsKind = z.enum(["Release", "Open source", "Case study", "Prototype", "Concept", "Experiment", "Write-up"]);
export type NewsKind = z.infer<typeof NewsKind>;

/**
 * One tile in a news item's preview (16-home-v2.md, section 4.1): a screenshot or render, or a
 * feature written out. An image tile without an image yet shows its brief on a placeholder plate.
 */
export const NewsTile = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("image"),
    image: z.string().regex(/^\/[\w./-]+\.(png|jpe?g|webp|avif)$/, "image must be a path under public/").optional(),
    alt: z.string().optional(),
    brief: z.string().min(1),
  }),
  z.object({
    kind: z.literal("feature"),
    text: z.string().min(1).max(90),
  }),
]);
export type NewsTile = z.infer<typeof NewsTile>;

/**
 * One item in the home page's News (16-home-v2.md, section 4.1): the latest work from an arm.
 * `tiles` is its preview, 3 to 5 tiles, the first an image. In frontmatter they are one line of
 * JSON: `tiles: [{"kind":"image","image":"/news/x.png","alt":"…","brief":"…"}, …]`.
 */
export const NewsItem = z.object({
  arm: Arm,
  kind: NewsKind,
  title: z.string().min(1),
  /** The day the project began (16-home-v2.md, 4.1 "Real items"): the projects are ongoing. */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
  summary: z.string().min(1),
  /** Its article on mourad.com (`/work/<slug>`), or an absolute URL. */
  href: z.union([z.string().regex(/^\/work\/[a-z0-9-]+$/, "href must be /work/<slug> or an absolute URL"), z.url()]),
  tiles: z.preprocess(
    (v) => (typeof v === "string" ? JSON.parse(v) : v),
    z
      .array(NewsTile)
      .min(3)
      .max(5)
      .refine((t) => t[0]?.kind === "image", "the first tile must be an image"),
  ),
  /**
   * The project page's facts (20-work-page.md, 1.7), each shown only when present. Each says only
   * what the article says: `status` is "Where it stands" in a few words; `stack` and `links` are
   * one line of JSON, like `tiles`.
   */
  /**
   * The project's logo, if it has one: a square image under public/, shown in its row on hover as a
   * 44 px disc (23-row-tag.md). Its whole mark must lie inside the square's inscribed circle.
   */
  logo: z.string().regex(/^\/[\w./-]+\.(png|webp|avif|svg)$/, "logo must be a path under public/").optional(),
  status: z.string().min(1).max(60).optional(),
  stack: z.preprocess((v) => (typeof v === "string" ? JSON.parse(v) : v), z.array(z.string().min(1).max(40)).min(1).max(10)).optional(),
  links: z
    .preprocess((v) => (typeof v === "string" ? JSON.parse(v) : v), z.array(z.object({ label: z.string().min(1).max(40), href: z.url() })).min(1).max(4))
    .optional(),
  placeholder: z.literal(true).optional(),
});
export type NewsItem = z.infer<typeof NewsItem>;

/** One open role (/careers). */
export const Role = z.object({
  arm: Arm,
  title: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  summary: z.string().min(1),
  location: z.string().min(1),
  type: z.string().min(1),
  apply: z.string().regex(/^(mailto:|\/contact)/, "apply must be a mailto: link or a /contact path"),
});
export type Role = z.infer<typeof Role>;
