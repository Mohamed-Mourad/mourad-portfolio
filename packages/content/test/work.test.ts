import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { work, workItem } from "../src/index.ts";

const head = (slug: string, date: string, extra = "") =>
  `---\narm: studio\nkind: Case study\ntitle: "${slug}"\ndate: ${date}\nsummary: "About ${slug}."\nhref: /work/${slug}\ntiles: [{"kind":"image","brief":"Main"},{"kind":"feature","text":"A feature."},{"kind":"image","brief":"Detail"}]\n${extra}---\n`;

function folder(): string {
  const dir = mkdtempSync(join(tmpdir(), "work-"));
  writeFileSync(join(dir, "a.mdx"), head("alpha", "2026-01-01") + "\n## The problem\n\nText.\n");
  writeFileSync(
    join(dir, "b.mdx"),
    head("beta", "2026-02-01", 'status: "Working prototype"\nstack: ["Go","Flutter"]\nlinks: [{"label":"Code","href":"https://example.com/b"}]\n') + "## What it is\n",
  );
  return dir;
}

test("work: every real item with a /work href, newest first", () => {
  assert.deepEqual(
    work(folder()).map((w) => w.slug),
    ["beta", "alpha"],
  );
});

test("work: the facts are optional, and parsed when present", () => {
  const [beta, alpha] = work(folder());
  assert.equal(beta?.item.status, "Working prototype");
  assert.deepEqual(beta?.item.stack, ["Go", "Flutter"]);
  assert.deepEqual(beta?.item.links, [{ label: "Code", href: "https://example.com/b" }]);
  assert.equal(alpha?.item.status, undefined);
  assert.equal(alpha?.item.stack, undefined);
});

test("workItem: the article is the body after the frontmatter", () => {
  const { item, body } = workItem("alpha", folder());
  assert.equal(item.title, "alpha");
  assert.match(body, /^\n## The problem\n\nText\.\n$/);
});

test("workItem: an unknown slug fails", () => {
  assert.throws(() => workItem("gamma", folder()), /no project page for "gamma"/);
});

test("work: the real items each have a page", () => {
  for (const w of work()) assert.ok(workItem(w.slug).body.includes("## "), w.slug);
});
