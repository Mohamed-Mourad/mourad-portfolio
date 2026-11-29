/*
  @mourad/content: what the arm sites publish (dated items) and open roles, read at build time.
  Only true things: both lists are empty until there is something real (PRODUCT.md).
*/
import { join } from "node:path";
import { contentRoot, readAll } from "./read";
import { Item, Role } from "./schema";

export { Arm, Item, Role } from "./schema";
export { frontmatter, readAll } from "./read";

/** "Latest from all three" shows only with at least this many real items (10-home-below-the-cards.md). */
export const LATEST_MIN = 3;

/** The newest items across the arms, newest first, or null (with the reason logged) when there are too few to show. */
export function latest(dir = join(contentRoot(), "items"), count = 3, log: (m: string) => void = console.log): Item[] | null {
  const items = readAll(dir, Item).sort((a, b) => b.date.localeCompare(a.date));
  if (items.length < LATEST_MIN) {
    log(`@mourad/content: latest has ${items.length} item${items.length === 1 ? "" : "s"}, needs ${LATEST_MIN}; section hidden`);
    return null;
  }
  return items.slice(0, count);
}

const ORDER = { labs: 0, studio: 1, robotics: 2 } as const;

/** Open roles, in arm order. */
export function roles(dir = join(contentRoot(), "roles")): Role[] {
  return readAll(dir, Role).sort((a, b) => ORDER[a.arm] - ORDER[b.arm] || a.title.localeCompare(b.title));
}

/** Whether /careers is on (any real role exists). */
export function hasRoles(dir?: string): boolean {
  return roles(dir).length > 0;
}
