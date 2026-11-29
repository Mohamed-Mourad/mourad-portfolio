import { test } from "node:test";
import assert from "node:assert/strict";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { latest, roles, hasRoles, frontmatter } from "../src/index.ts";

const here = dirname(fileURLToPath(import.meta.url));
const fx = join(here, "__fixtures__");
const empty = mkdtempSync(join(tmpdir(), "content-"));

test("latest: the three newest across arms, newest first", () => {
  const got = latest(join(fx, "items"), 3, () => {});
  assert.ok(got);
  assert.deepEqual(
    got.map((i) => i.date),
    ["2026-01-14", "2026-01-13", "2026-01-12"],
  );
});

test("latest: hidden, and says why, with fewer than three items", () => {
  const said: string[] = [];
  assert.equal(latest(empty, 3, (m) => said.push(m)), null);
  assert.match(said[0] ?? "", /0 items, needs 3; section hidden/);
});

test("the real content folders are empty: nothing is invented", () => {
  const root = join(here, "..");
  assert.equal(latest(join(root, "items"), 3, () => {}), null);
  assert.equal(hasRoles(join(root, "roles")), false);
});

test("roles: read and validated; careers is on only with a role", () => {
  assert.equal(roles(join(fx, "roles")).length, 1);
  assert.equal(hasRoles(join(fx, "roles")), true);
  assert.equal(hasRoles(empty), false);
});

test("frontmatter: quoted and bare values", () => {
  assert.deepEqual(frontmatter('---\na: "x: y"\nb: 2\n---\nbody'), { a: "x: y", b: "2" });
});
