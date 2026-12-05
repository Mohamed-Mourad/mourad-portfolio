/*
  @mourad/content: what the arm sites publish (dated items) and open roles, read at build time.
  Only true things: both lists are empty until there is something real (PRODUCT.md).
*/
import { join } from "node:path";
import { contentRoot, readAll, readEntries } from "./read";
import { Item, NewsItem, Role } from "./schema";
import { previewPlaceholders, assertNotProduction } from "./preview";
import { PLACEHOLDER_NEWS } from "../placeholders/news";

export { Arm, Item, NewsItem, NewsKind, NewsTile, Role } from "./schema";
export { isProduction, previewPlaceholders } from "./preview";
export { body, frontmatter, readAll, readEntries } from "./read";

/** "Latest from both arms" shows only with at least this many real items (10-home-below-the-cards.md). */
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

const ORDER = { labs: 0, studio: 1 } as const;

/** Open roles, in arm order. */
export function roles(dir = join(contentRoot(), "roles")): Role[] {
  return readAll(dir, Role).sort((a, b) => ORDER[a.arm] - ORDER[b.arm] || a.title.localeCompare(b.title));
}

/** Whether /careers is on (any real role exists). */
export function hasRoles(dir?: string): boolean {
  return roles(dir).length > 0;
}

/** News shows only with at least this many items, and at most NEWS_MAX (16-home-v2.md, 4.1 "Real items"). */
export const NEWS_MIN = 3;
export const NEWS_MAX = 10;
/** Preview builds top the real items up to this many with placeholders. */
const NEWS_PREVIEW = 6;

type Env = Record<string, string | undefined>;

/**
 * The home page's News (16-home-v2.md, section 4.1): the newest items across the arms, newest
 * first, 3 to 10 of them. Real items always come first. In a preview build
 * (MOURAD_PREVIEW_PLACEHOLDERS=1) placeholders fill the layout up to 6; otherwise, with fewer than 3 real items, the section is
 * hidden (null) and the build says why. A placeholder can never reach a production render.
 */
export function news(
  dir = join(contentRoot(), "news"),
  { env = process.env, log = console.log }: { env?: Env; log?: (m: string) => void } = {},
): NewsItem[] | null {
  const byDate = (a: NewsItem, b: NewsItem) => b.date.localeCompare(a.date);
  const real = readAll(dir, NewsItem).sort(byDate);
  let items = real;
  if (real.length < NEWS_PREVIEW && previewPlaceholders(env)) {
    const fill = PLACEHOLDER_NEWS.slice(0, NEWS_PREVIEW - real.length);
    items = [...real, ...fill];
  }
  if (items.length < NEWS_MIN) {
    log(`@mourad/content: news has ${items.length} item${items.length === 1 ? "" : "s"}, needs ${NEWS_MIN}; section hidden`);
    return null;
  }
  const shown = items.slice(0, NEWS_MAX);
  if (shown.some((i) => i.placeholder)) assertNotProduction(env);
  return shown;
}

/** One project page (20-work-page.md): a real News item whose href is /work/<slug>. */
export type Work = { slug: string; item: NewsItem };

const slugOf = (item: NewsItem) => item.href.match(/^\/work\/([a-z0-9-]+)$/)?.[1];

/** Every project page, newest first: real items only (a placeholder never gets a page). */
export function work(dir = join(contentRoot(), "news")): Work[] {
  return readEntries(dir, NewsItem)
    .map(({ data }) => ({ slug: slugOf(data), item: data }))
    .filter((w): w is Work => !!w.slug && !w.item.placeholder)
    .sort((a, b) => b.item.date.localeCompare(a.item.date));
}

/** A project page's item and its article (the MDX body). An unknown slug fails the build. */
export function workItem(slug: string, dir = join(contentRoot(), "news")): Work & { body: string } {
  const found = readEntries(dir, NewsItem).find(({ data }) => !data.placeholder && slugOf(data) === slug);
  if (!found) throw new Error(`@mourad/content: no project page for "${slug}"`);
  return { slug, item: found.data, body: found.body };
}
