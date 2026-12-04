import { z } from "zod";

export const Arm = z.enum(["labs", "studio", "robotics"]);
export type Arm = z.infer<typeof Arm>;

/** One dated item from an arm site (Latest from all three). */
export const Item = z.object({
  arm: Arm,
  title: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
  summary: z.string().min(1),
  href: z.url(),
});
export type Item = z.infer<typeof Item>;

/** What kind of work a news item is. */
export const NewsKind = z.enum(["Release", "Open source", "Case study", "Concept", "Experiment", "Write-up"]);
export type NewsKind = z.infer<typeof NewsKind>;

/**
 * One item in the home page's News (16-home-v2.md, section 4.1): the latest work from an arm.
 * `image` is the real image (its engraved stills sit beside it, scripts/engrave). `brief` says what
 * the image must be, and is what a placeholder plate shows until there is one.
 */
export const NewsItem = z.object({
  arm: Arm,
  kind: NewsKind,
  title: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
  summary: z.string().min(1),
  href: z.url(),
  image: z.string().regex(/^\/[\w./-]+\.(png|jpe?g|webp|avif)$/, "image must be a path under public/").optional(),
  alt: z.string().optional(),
  brief: z.string().optional(),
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
