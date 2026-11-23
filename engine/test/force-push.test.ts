import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { withApi } from "./api-helpers.ts";

const NOTE = "projects/garden-shed.md";
const MINE = "# Notes\n\n- 2026-11-05 · Ask about the cottage dates\n";

test("force push: a stale device version replaces the server copy, and one undo brings the server copy back", () => withApi(async (a) => {
  const before = readFileSync(join(a.root, NOTE), "utf8");
  const pushed = await a.call("POST", "/api/force-push", { path: NOTE, body: MINE });
  assert.equal(pushed.status, 200, JSON.stringify(pushed.data));
  assert.equal(pushed.data.replaced, true);
  assert.match(readFileSync(join(a.root, NOTE), "utf8"), /Ask about the cottage dates/);
  assert.equal((await a.call("POST", "/api/undo", {})).status, 200);
  assert.equal(readFileSync(join(a.root, NOTE), "utf8"), before);
}));

test("force push: a note that is gone is added again at its path, and one undo removes it", () => withApi(async (a) => {
  rmSync(join(a.root, NOTE));
  const pushed = await a.call("POST", "/api/force-push", { path: NOTE, body: MINE });
  assert.equal(pushed.status, 200, JSON.stringify(pushed.data));
  assert.equal(pushed.data.replaced, false);
  assert.match(readFileSync(join(a.root, NOTE), "utf8"), /Ask about the cottage dates/);
  assert.equal((await a.call("POST", "/api/undo", {})).status, 200);
  assert.equal(existsSync(join(a.root, NOTE)), false);
}));

test("force push: a body over 60 KB is refused with 413 and the note stays as it was", () => withApi(async (a) => {
  const before = readFileSync(join(a.root, NOTE), "utf8");
  const pushed = await a.call("POST", "/api/force-push", { path: NOTE, body: "a".repeat(61 * 1024) });
  assert.equal(pushed.status, 413);
  assert.equal(readFileSync(join(a.root, NOTE), "utf8"), before);
}));

test("force push: a body that starts with front matter is refused with 400", () => withApi(async (a) => {
  const before = readFileSync(join(a.root, NOTE), "utf8");
  const pushed = await a.call("POST", "/api/force-push", { path: NOTE, body: "---\ntitle: Mine\n---\n\nHello\n" });
  assert.equal(pushed.status, 400);
  assert.equal(readFileSync(join(a.root, NOTE), "utf8"), before);
}));

test("force push: a server note with broken front matter is refused with 400 and left alone", () => withApi(async (a) => {
  const broken = "---\ntype: Project\ntitle: [unclosed\n---\n\n# Notes\n";
  writeFileSync(join(a.root, NOTE), broken);
  const pushed = await a.call("POST", "/api/force-push", { path: NOTE, body: MINE });
  assert.equal(pushed.status, 400);
  assert.equal(readFileSync(join(a.root, NOTE), "utf8"), broken);
}));

const BAD_PATHS = [
  { path: "../x.md", status: 400 },
  { path: "projects/.hidden.md", status: 400 },
  { path: ".git/x.md", status: 400 },
  { path: "sources/x.md", status: 403 },
  { path: ".archive/x.md", status: 403 },
  { path: "projects/x.txt", status: 400 },
];

for (const c of BAD_PATHS) {
  test(`force push: the path ${c.path} is refused with ${c.status} and nothing is written`, () => withApi(async (a) => {
    const pushed = await a.call("POST", "/api/force-push", { path: c.path, body: MINE });
    assert.equal(pushed.status, c.status);
    assert.equal(existsSync(join(a.root, c.path)), false);
  }));
}
