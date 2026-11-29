import type { Metadata } from "next";

/** Indexing stays off until the founder flips MOURAD_INDEXABLE=1 at launch (15-platform.md). */
export const INDEXABLE = process.env.MOURAD_INDEXABLE === "1";
export const SITE_URL = process.env.MOURAD_SITE_URL ?? "https://mourad.com";

/** A page's metadata: true statements only, its canonical URL, and the indexing switch. */
export function pageMeta({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: INDEXABLE ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: { title, description, url: path, siteName: "Mourad", type: "website", locale: "en" },
    twitter: { card: "summary_large_image", title, description },
  };
}
