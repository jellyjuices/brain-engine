import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { apiBrain, apiFor } from "./api-helpers.ts";

const HEAD = "---\r\ntype: Project\r\ntitle: \"Shed\r\ndescription: kept words\r\ntags: [home]\r\n---\r\n\r\n";
const BROKEN = `${HEAD}# Notes\r\n\r\nSee [Alex](../people/alex-sample.md).\r\n\r\n`;
const PATH = "projects/broken.md";

function brokenBrain(): string {
  const root = apiBrain();
  writeFileSync(join(root, PATH), BROKEN);
  return root;
}
const read = (root: string, rel: string) => readFileSync(join(root, rel), "utf8");

test("a delete keeps a note with a broken top part byte for byte, and undo brings it back", async (t) => {
  const api = await apiFor(t, brokenBrain());
  const del = await api.call("DELETE", `/api/notes/${PATH}`);
  assert.equal(read(api.root, del.data.archived), BROKEN);
  assert.equal((await api.call("POST", "/api/undo", {})).status, 200);
  assert.equal(read(api.root, PATH), BROKEN);
  assert.equal(existsSync(join(api.root, del.data.archived)), false);
});

test("an Inbox delete keeps a broken Inbox item byte for byte", async (t) => {
  const root = apiBrain();
  writeFileSync(join(root, "inbox/broken.md"), BROKEN);
  const api = await apiFor(t, root);
  const res = await api.call("POST", "/api/inbox-drop", { path: "inbox/broken.md" });
  assert.equal(read(api.root, res.data.to), BROKEN);
});

test("a body edit keeps the broken top part, and its undo works", async (t) => {
  const api = await apiFor(t, brokenBrain());
  assert.equal((await api.call("POST", "/api/tags", { path: PATH, add: ["home"] })).status, 200);
  const tagged = read(api.root, PATH);
  assert.ok(tagged.startsWith(HEAD));
  assert.match(tagged, /#home/);
  assert.equal((await api.call("POST", "/api/undo", {})).status, 200);
  assert.equal(read(api.root, PATH), BROKEN);
});

test("a link fix, by a delete or new file names, keeps the broken top part", async (t) => {
  const api = await apiFor(t, brokenBrain());
  writeFileSync(join(api.root, "people/alex-sample.md"), "---\ntype: Person\ntitle: Alex New\ndescription: A person.\n---\n\n# Who\n");
  assert.equal((await api.call("POST", "/api/file-names", { write: true })).status, 200);
  assert.ok(read(api.root, PATH).startsWith(HEAD));
  assert.match(read(api.root, PATH), /alex-new\.md/);
  assert.equal((await api.call("DELETE", "/api/notes/people/alex-new.md", { links: true })).status, 200);
  assert.ok(read(api.root, PATH).startsWith(HEAD));
  assert.doesNotMatch(read(api.root, PATH), /alex-new\.md/);
});

test("a field edit of a note with a broken top part is refused and writes nothing", async (t) => {
  const api = await apiFor(t, brokenBrain());
  const note = await api.call("GET", `/api/notes/${PATH}`);
  const res = await api.call("PUT", `/api/notes/${PATH}`, { base: note.data.hash, title: "New name" });
  assert.equal(res.status, 400);
  assert.match(res.data.error, /top part .* has an error/);
  assert.equal(read(api.root, PATH), BROKEN);
});
