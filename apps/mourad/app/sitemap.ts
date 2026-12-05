import type { MetadataRoute } from "next";
import { hasRoles, work } from "@mourad/content";
import { SITE_URL } from "./_site/meta";

/** The sitemap: /careers only while it is on (15-platform.md), and every project page (20-work-page.md). */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/about",
    "/contact",
    "/privacy",
    ...(hasRoles() ? ["/careers"] : []),
    ...work().map(({ slug }) => `/work/${slug}`),
  ];
  return paths.map((p) => ({ url: `${SITE_URL}${p === "/" ? "" : p}` }));
}
