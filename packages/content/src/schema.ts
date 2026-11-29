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
