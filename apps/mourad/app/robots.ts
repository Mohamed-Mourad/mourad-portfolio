import type { MetadataRoute } from "next";
import { INDEXABLE, SITE_URL } from "./_site/meta";

/** Crawlers: everything allowed once MOURAD_INDEXABLE=1, nothing before (15-platform.md). */
export default function robots(): MetadataRoute.Robots {
  return INDEXABLE
    ? { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_URL}/sitemap.xml` }
    : { rules: { userAgent: "*", disallow: "/" } };
}
