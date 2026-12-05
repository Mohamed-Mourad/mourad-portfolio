import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { z } from "zod";

/** The YAML subset the frontmatter uses: `key: value` lines, values optionally quoted. */
export function frontmatter(src: string): Record<string, string> {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m?.[1]) throw new Error("no frontmatter");
  const out: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!kv?.[1]) continue;
    let v = (kv[2] ?? "").trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    out[kv[1]] = v;
  }
  return out;
}

/** The source after its frontmatter: an MDX file's body. */
export function body(src: string): string {
  return src.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
}

/** Every .mdx file in a folder, validated, with its body; a file that does not validate fails the build. */
export function readEntries<S extends z.ZodType>(dir: string, schema: S): Array<{ file: string; data: z.infer<S>; body: string }> {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => {
      const src = readFileSync(join(dir, f), "utf8");
      const parsed = schema.safeParse(frontmatter(src));
      if (!parsed.success) throw new Error(`@mourad/content: ${f}: ${parsed.error.message}`);
      return { file: f, data: parsed.data, body: body(src) };
    });
}

/** Reads and validates every .mdx file in a folder; a file that does not validate fails the build. */
export function readAll<S extends z.ZodType>(dir: string, schema: S): Array<z.infer<S>> {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => {
      const parsed = schema.safeParse(frontmatter(readFileSync(join(dir, f), "utf8")));
      if (!parsed.success) throw new Error(`@mourad/content: ${f}: ${parsed.error.message}`);
      return parsed.data;
    });
}

/** This package's folder, found from wherever the app is built (apps/mourad) or tested. */
export function contentRoot(): string {
  for (const c of [resolve(process.cwd(), "../../packages/content"), resolve(process.cwd(), "packages/content"), process.cwd()])
    if (existsSync(join(c, "src", "schema.ts")) && existsSync(join(c, "items"))) return c;
  throw new Error("@mourad/content: package folder not found");
}
