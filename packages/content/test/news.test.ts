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

test("news: the real folder is empty, nothing is invented", () => {
  assert.equal(news(join(here, "..", "news"), { env: {}, log: quiet }), null);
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
