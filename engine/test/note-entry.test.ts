import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { withApi } from "./api-helpers.ts";

const ALEX = "people/alex-sample.md";
const GOAL = "goals/run-a-10k.md";
const LAMP ="things/brass-lamp.md";
const file = (root: string, path: string) => readFileSync(join(root, path), "utf8");
const journals = (root: string) => (existsSync(join(root, "journal")) ? readdirSync(join(root, "journal")) : []);

test("note entry: lands under # Notes in the person's own note, with the date, and makes no journal note", () => withApi(async (a) => {
  const r = await a.call("POST", "/api/note-entry", { path: ALEX, date: "2026-11-14", text: "Likes tea, not coffee.", client_id: "n1" });
  assert.equal(r.status, 200);
  const body = file(a.root, ALEX);
  assert.match(body, /# Notes\n[\s\S]*- 2026-11-14 · Likes tea, not coffee\./);
  assert.deepEqual(journals(a.root), []);
  assert.equal((await a.call("GET", "/api/unsorted")).data.count, 0);
}));

test("note entry: a note without a # Notes heading gets one at the end", () => withApi(async (a) => {
  mkdirSync(join(a.root, "things"), { recursive: true });
  writeFileSync(join(a.root, LAMP), "---\ntype: Thing\ntitle: Brass lamp\ndescription: A lamp.\n---\n\nFound at the flea market.\n");
  await a.call("POST", "/api/note-entry", { path: LAMP, date: "2026-11-14", text: "Needs a new cord." });
  assert.equal(file(a.root, LAMP).endsWith("Found at the flea market.\n\n# Notes\n\n- 2026-11-14 · Needs a new cord.\n"), true, file(a.root, LAMP));
}));

test("note entry: a multi-line note stays whole under one dated bullet", () => withApi(async (a) => {
  await a.call("POST", "/api/note-entry", { path: ALEX, date: "2026-11-14", text: "Gift ideas:\n- a **blue** mug\n- tea" });
  assert.match(file(a.root, ALEX), /- 2026-11-14 · Gift ideas:\n {2}- a \*\*blue\*\* mug\n {2}- tea\n/);
}));

test("note entry: one undo takes it back", () => withApi(async (a) => {
  const before = file(a.root, ALEX);
  const r = await a.call("POST", "/api/note-entry", { path: ALEX, date: "2026-11-14", text: "Likes tea." });
  assert.equal((await a.call("POST", "/api/undo", { id: r.data.undo_id })).status, 200);
  assert.equal(file(a.root, ALEX), before);
}));

test("note entry: a retry with the same client id adds nothing twice", () => withApi(async (a) => {
  const send = () => a.call("POST", "/api/note-entry", { path: ALEX, date: "2026-11-14", text: "Likes tea.", client_id: "n9" });
  await send();
  const again = await send();
  assert.equal(again.data.created, false);
  assert.equal(file(a.root, ALEX).split("Likes tea.").length, 2);
}));

test("note entry: a journal note is refused", () => withApi(async (a) => {
  const made = await a.call("POST", "/api/journal", { date: "2026-11-14", text: "Quiet night.", created_at: "2026-11-14T21:05:00" });
  const r = await a.call("POST", "/api/note-entry", { path: made.data.path, date: "2026-11-14", text: "More." });
  assert.equal(r.status, 400);
  assert.doesNotMatch(file(a.root, made.data.path), /# Notes/);
}));

test("note entry: a goal accepts an entry under its own # Notes", () => withApi(async (a) => {
  mkdirSync(join(a.root, "goals"), { recursive: true });
  writeFileSync(join(a.root, GOAL), "---\ntype: Goal\ntitle: Run a 10k\ndescription: Run it.\nstatus: active\n---\n\n# Notes\n");
  const r = await a.call("POST", "/api/note-entry", { path: GOAL, date: "2026-11-14", text: "Booked the race." });
  assert.equal(r.status, 200);
  assert.match(file(a.root, GOAL), /# Notes\n\n- 2026-11-14 · Booked the race\.\n/);
}));

const OPEN = "- 2026-11-10 · open · Does Alex still like tea? · by owner";
const CLOSED = "- 2026-11-10 · done 2026-11-14 · Does Alex still like tea? · by owner";

function withQuestion(root: string): string {
  writeFileSync(join(root, ALEX), `---\ntype: Person\ntitle: Alex Sample\ndescription: A friend.\n---\n\n# Notes\n\n${OPEN}\n`);
  return file(root, ALEX);
}

const answer = (more: object = {}) => ({ path: ALEX, date: "2026-11-14", text: "Yes.\nGreen tea now.", closes: OPEN, ...more });

test("note entry: closes adds the answer and marks the open line done, and one undo takes both back", () => withApi(async (a) => {
  const before = withQuestion(a.root);
  const r = await a.call("POST", "/api/note-entry", answer());
  assert.equal(r.status, 200);
  const body = file(a.root, ALEX);
  assert.equal(body.includes(`# Notes\n\n${CLOSED}\n- 2026-11-14 · Yes.\n  Green tea now.\n`), true, body);
  assert.equal((await a.call("POST", "/api/undo", { id: r.data.undo_id })).status, 200);
  assert.equal(file(a.root, ALEX), before);
}));

test("note entry: a second send of an answer adds nothing twice", () => withApi(async (a) => {
  withQuestion(a.root);
  const send = () => a.call("POST", "/api/note-entry", answer({ client_id: "n5" }));
  await send();
  const after = file(a.root, ALEX);
  assert.equal((await send()).data.created, false);
  assert.equal(file(a.root, ALEX), after);
}));

test("note entry: when the open line changed, the answer is added and nothing is closed", () => withApi(async (a) => {
  withQuestion(a.root);
  const r = await a.call("POST", "/api/note-entry", answer({ closes: "- 2026-11-10 · open · Does Alex like coffee?" }));
  assert.equal(r.status, 200);
  const body = file(a.root, ALEX);
  assert.equal(body.includes(`${OPEN}\n- 2026-11-14 · Yes.`), true, body);
  assert.doesNotMatch(body, /· done /);
}));

test("note entry: closes that is not an open line changes no other line", () => withApi(async (a) => {
  withQuestion(a.root);
  await a.call("POST", "/api/note-entry", answer({ closes: "# Notes" }));
  const body = file(a.root, ALEX);
  assert.equal(body.includes(`# Notes\n\n${OPEN}\n- 2026-11-14 · Yes.`), true, body);
}));

test("note entry: a path that climbs out of the brain is 400", () => withApi(async (a) => {
  assert.equal((await a.call("POST", "/api/note-entry", { path: "../x.md", date: "2026-11-14", text: "Hi." })).status, 400);
}));

test("note entry: a missing note is 404 and an empty text or bad date is 400", async () => withApi(async (a) => {
  assert.equal((await a.call("POST", "/api/note-entry", { path: "people/nobody.md", date: "2026-11-14", text: "Hi." })).status, 404);
  assert.equal((await a.call("POST", "/api/note-entry", { path: ALEX, date: "2026-11-14", text: "  " })).status, 400);
  assert.equal((await a.call("POST", "/api/note-entry", { path: ALEX, date: "Nov 14", text: "Hi." })).status, 400);
}));
