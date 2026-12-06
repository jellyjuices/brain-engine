import { test } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { apiBrain, apiFor } from "./api-helpers.ts";

const ALEX = "../people/alex-sample.md";
const RELATION = `- [Alex Sample](${ALEX}) · member`;
const TODO = `- [ ] Ask about the paint · with [Alex Sample](${ALEX}) · due 2026-12-10`;
const BOTH = `- fact · Alex likes blue · re [Alex Sample](${ALEX}) · see [Alex](${ALEX})`;
const INLINE = `Met [Alex Sample](${ALEX}) at the hardware store.`;
const FILES = ["groups/book-club.md", "topics/paint.md", "people/alex-sample.md"];

function linkedBrain(): string {
  const root = apiBrain();
  writeFileSync(
    join(root, "groups/book-club.md"),
    `---\ntype: Group\ntitle: Book club\n---\n\n# People\n\n${RELATION}\n`,
  );
  writeFileSync(
    join(root, "topics/paint.md"),
    `---\ntype: Topic\ntitle: Paint\n---\n\n# To-dos\n\n${TODO}\n\n# Notes\n\n${BOTH}\n${INLINE}\n`,
  );
  appendFileSync(join(root, "people/alex-sample.md"), `\nSee [Alex Sample](alex-sample.md).\n`);
  return root;
}

function read(root: string, path: string): string {
  return readFileSync(join(root, path), "utf8");
}

test("delete with links removes every reference, keeps the to-do words and due, and answers the line count", async (t) => {
  const root = linkedBrain();
  const api = await apiFor(t, root);

  const r = await api.call("DELETE", "/api/notes/people/alex-sample.md", { links: true });

  assert.equal(r.status, 200);
  assert.equal(r.data.links, 4);
  assert.equal(existsSync(join(root, "people/alex-sample.md")), false);
  assert.doesNotMatch(read(root, "groups/book-club.md"), /alex-sample|member/);
  const paint = read(root, "topics/paint.md");
  assert.doesNotMatch(paint, /alex-sample/);
  assert.match(paint, /^- \[ \] Ask about the paint · due 2026-12-10$/m);
  assert.match(paint, /^- fact · Alex likes blue · see Alex$/m);
  assert.match(paint, /^Met Alex Sample at the hardware store\.$/m);
});

test("one undo puts the note, the archive and every other note back byte for byte", async (t) => {
  const root = linkedBrain();
  const before = FILES.map((f) => read(root, f));
  const api = await apiFor(t, root);
  const del = await api.call("DELETE", "/api/notes/people/alex-sample.md", { links: true });

  const log = await api.call("GET", "/api/log?n=1");
  const undo = await api.call("POST", "/api/undo", {});

  assert.equal(log.data.entries[0].undoable, true);
  assert.equal(undo.status, 200);
  assert.deepEqual(
    FILES.map((f) => read(root, f)),
    before,
  );
  assert.equal(existsSync(join(root, del.data.archived)), false);
});

test("plain delete leaves the other notes alone and answers links 0", async (t) => {
  const root = linkedBrain();
  const before = FILES.slice(0, 2).map((f) => read(root, f));
  const api = await apiFor(t, root);

  const r = await api.call("DELETE", "/api/notes/people/alex-sample.md");

  assert.equal(r.status, 200);
  assert.equal(r.data.links, 0);
  assert.deepEqual(
    FILES.slice(0, 2).map((f) => read(root, f)),
    before,
  );
});

test("links that is not the JSON true leaves the other notes alone", async (t) => {
  const root = linkedBrain();
  const before = FILES.slice(0, 2).map((f) => read(root, f));
  const api = await apiFor(t, root);

  const r = await api.call("DELETE", "/api/notes/people/alex-sample.md", { links: "true" });

  assert.equal(r.data.links, 0);
  assert.deepEqual(
    FILES.slice(0, 2).map((f) => read(root, f)),
    before,
  );
});
