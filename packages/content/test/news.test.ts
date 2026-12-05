import { test } from "node:test";
import assert from "node:assert/strict";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { news, previewPlaceholders } from "../src/index.ts";

const here = dirname(fileURLToPath(import.meta.url));
const empty = mkdtempSync(join(tmpdir(), "news-"));
const quiet = () => {};

test("news: hidden without real items when placeholders are off", () => {
  const said: string[] = [];
  assert.equal(news(empty, { env: {}, log: (m) => said.push(m) }), null);
  assert.match(said[0] ?? "", /0 items, needs 3; section hidden/);
});

/** Writes n minimal real items, a day apart, into a fresh folder. */
function realItems(n: number): string {
  const dir = mkdtempSync(join(tmpdir(), `news-${n}-`));
  for (let k = 0; k < n; k++) {
    const date = `2026-01-${String(k + 1).padStart(2, "0")}`;
    writeFileSync(
      join(dir, `i${k}.mdx`),
      `---\narm: labs\nkind: Prototype\ntitle: "Item ${k}"\ndate: ${date}\nsummary: "Item ${k}."\nhref: /work/item-${k}\ntiles: [{"kind":"image","brief":"Main"},{"kind":"feature","text":"A feature."},{"kind":"image","brief":"Detail"}]\n---\n`,
    );
  }
  return dir;
}

test("news: every real item shows, from 3 up to 10, newest first", () => {
  for (const n of [3, 4, 5, 7, 10]) {
    const got = news(realItems(n), { env: {}, log: quiet });
    assert.ok(got);
    assert.equal(got.length, n);
    assert.deepEqual(got.map((i) => i.date), [...got.map((i) => i.date)].sort().reverse());
  }
  assert.equal(news(realItems(12), { env: {}, log: quiet })?.length, 10);
  assert.equal(news(realItems(2), { env: {}, log: quiet }), null);
});

test("news: the real items are real (no placeholder, an article on /work, an image tile with alt text when it has an image)", () => {
  const got = news(join(here, "..", "news"), { env: {}, log: quiet }) ?? [];
  for (const it of got) {
    assert.equal(it.placeholder, undefined, it.title);
    assert.match(it.href, /^\/work\/[a-z0-9-]+$/, it.title);
    for (const t of it.tiles) if (t.kind === "image" && t.image) assert.ok(t.alt && t.alt.length > 10, `${it.title}: ${t.brief}`);
  }
});

test("news: a preview build fills the layout with six marked placeholders, newest first", () => {
  const got = news(empty, { env: { MOURAD_PREVIEW_PLACEHOLDERS: "1" }, log: quiet });
  assert.ok(got);
  assert.equal(got.length, 6);
  assert.ok(got.every((i) => i.placeholder === true));
  assert.deepEqual(got.map((i) => i.date), [...got.map((i) => i.date)].sort().reverse());
});

test("news: real items come first, placeholders only fill what is left", () => {
  const dir = mkdtempSync(join(tmpdir(), "news-real-"));
  writeFileSync(
    join(dir, "a.mdx"),
    '---\narm: labs\nkind: Release\ntitle: "Real"\ndate: 2025-01-01\nsummary: "A real item."\nhref: https://labs.mourad.com/real\ntiles: [{"kind":"image","image":"/news/real.png","alt":"The real screen","brief":"Main screen"},{"kind":"feature","text":"One real feature."},{"kind":"image","brief":"Detail"}]\n---\n',
  );
  const got = news(dir, { env: { MOURAD_PREVIEW_PLACEHOLDERS: "1" }, log: quiet });
  assert.ok(got);
  assert.equal(got[0]?.title, "Real");
  assert.equal(got[0]?.placeholder, undefined);
  assert.equal(got[0]?.tiles.length, 3);
  assert.equal(got[0]?.tiles[1]?.kind, "feature");
  assert.equal(got.length, 6);
});

test("news: placeholders can never reach a production build", () => {
  for (const env of [
    { MOURAD_PREVIEW_PLACEHOLDERS: "1", VERCEL_ENV: "production" },
    { MOURAD_PREVIEW_PLACEHOLDERS: "1", MOURAD_INDEXABLE: "1" },
  ]) {
    assert.throws(() => news(empty, { env, log: quiet }), /never ship/);
    assert.throws(() => previewPlaceholders(env), /never ship/);
  }
});

test("news: with placeholders off, a production build shows only real items", () => {
  assert.equal(news(empty, { env: { VERCEL_ENV: "production" }, log: quiet }), null);
});

test("news: every placeholder has a 3-5 tile preview that opens on an image", () => {
  const got = news(empty, { env: { MOURAD_PREVIEW_PLACEHOLDERS: "1" }, log: quiet });
  assert.ok(got);
  for (const it of got) {
    assert.ok(it.tiles.length >= 3 && it.tiles.length <= 5, it.title);
    assert.equal(it.tiles[0]?.kind, "image", it.title);
  }
});
