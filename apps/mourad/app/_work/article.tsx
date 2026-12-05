import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ComponentProps, ReactNode } from "react";
import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import styles from "./work.module.css";

/*
  A project page's article (20-work-page.md, 1.3): the MDX body, compiled to static HTML on the
  server at build time. It sends no JavaScript. The body is split at its `##` headings, so the page
  can place the feature line and the figures between sections and list the sections in "On this
  page". MDX comments (each body's sources trail) are dropped by the compiler.
*/

export type ArticleSection = { id: string; title: string; source: string };

/** A heading's id, from its text: "What we built" → "what-we-built". */
export const idOf = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** The body's sections, at its `##` headings. Anything before the first heading is dropped (the articles have none). */
export function sectionsOf(body: string): ArticleSection[] {
  return body
    .split(/^## /m)
    .slice(1)
    .map((chunk) => {
      const nl = chunk.indexOf("\n");
      const title = (nl < 0 ? chunk : chunk.slice(0, nl)).trim();
      return { id: idOf(title), title, source: nl < 0 ? "" : chunk.slice(nl + 1) };
    });
}

const external = (href: string) => /^https?:\/\//.test(href);

/** The components a body may use; MDX's JSX is limited to these (and Shot, given per page). */
const components = {
  a: ({ href = "", children }: ComponentProps<"a">) =>
    external(href) ? (
      <a href={href} rel="noopener">
        {children}
        <span aria-hidden="true"> ↗</span>
      </a>
    ) : (
      <a href={href}>{children}</a>
    ),
  h3: ({ children }: { children?: ReactNode }) => <h3 className={styles.h3}>{children}</h3>,
};

/** One section's body, as static elements. */
export async function SectionBody({
  source,
  shot,
}: {
  source: string;
  shot: (props: { n: number }) => ReactNode;
}) {
  const { default: Content } = await evaluate(source, { ...runtime, development: false });
  return <Content components={{ ...components, Shot: shot }} />;
}

/** The pixel size of a WebP under public/ (the captures are WebP), from its header. */
export function webpSize(path: string): { w: number; h: number } | null {
  try {
    const b = readFileSync(join(process.cwd(), "public", path));
    if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WEBP") return null;
    const chunk = b.toString("ascii", 12, 16);
    if (chunk === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    if (chunk === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    if (chunk === "VP8L") {
      const bits = b.readUInt32LE(21);
      return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
    }
    return null;
  } catch {
    return null;
  }
}
