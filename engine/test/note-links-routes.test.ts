import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { appendFileSync, writeFileSync, existsSync, readFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { apiBrain, apiFor, startApi } from "./api-helpers.ts";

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

test("references lists relation, link and inline lines once each, skips the note's own lines and takes a path without .md", async (t) => {
  const api = await apiFor(t, linkedBrain());
  const full = await api.call("GET", `/api/references?path=${encodeURIComponent("people/alex-sample.md")}`);
  const short = await api.call("GET", `/api/references?path=${encodeURIComponent("people/alex-sample")}`);
  assert.deepEqual([full.status, short.data], [200, full.data]);
  assert.deepEqual(full.data, {
    path: "people/alex-sample.md",
    total: 4,
    counts: { relation: 1, link: 2, inline: 1 },
    refs: [
      { path: "groups/book-club.md", line: RELATION, kind: "relation" },
      { path: "topics/paint.md", line: TODO, kind: "link" },
      { path: "topics/paint.md", line: BOTH, kind: "link" },
      { path: "topics/paint.md", line: INLINE, kind: "inline" },
    ],
  });
});

test("references for a note nobody links to is total 0", async (t) => {
  const api = await apiFor(t);

  const r = await api.call("GET", "/api/references?path=projects/garden-shed.md");

  assert.deepEqual(r.data, {
    path: "projects/garden-shed.md",
    total: 0,
    counts: { relation: 0, link: 0, inline: 0 },
    refs: [],
  });
});

test("references with no path is 400", async (t) => {
  const api = await apiFor(t);

  const r = await api.call("GET", "/api/references");

  assert.equal(r.status, 400);
  assert.match(r.data.error, /Missing "path"/);
});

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

const SHED = "projects/garden-shed.md";

function put(root: string, rel: string, front: string, body: string) {
  writeFileSync(join(root, rel), `---\n${front}\n---\n\n${body}`);
}

function goalBrain(): string {
  const root = apiBrain();
  mkdirSync(join(root, "goals"), { recursive: true });
  put(root, "goals/run-far.md", "type: Goal\ntitle: Run far\nstatus: active\nareas: [health]", "# Why\n\n# Targets\n\n- [ ] Run 10 km\n\n# Notes\n\nSee [the shed](../projects/garden-shed.md).\n");
  put(root, "goals/build-skills.md", "type: Goal\ntitle: Build skills\nstatus: active\nareas: [work, craft]", "# Why\n\n# Targets\n\n# Notes\n");
  put(root, "goals/rest-more.md", "type: Goal\ntitle: Rest more\nstatus: active\nareas: [health]", "# Why\n\n# Targets\n\n# Notes\n");
  appendFileSync(join(root, SHED), "\nGoal: [Build skills](../goals/build-skills.md)\n");
  return root;
}

async function api(t: TestContext) {
  const a = await startApi({}, goalBrain());
  t.after(() => a.close());
  return a;
}

test("a note's goals are the goals it links to and the goals that link to it, by title", async (t) => {
  const a = await api(t);
  const { status, data } = await a.call("GET", `/api/note-goals?path=${SHED}`);
  assert.equal(status, 200);
  assert.deepEqual(data.goals, [
    { path: "goals/build-skills.md", title: "Build skills", areas: ["work", "craft"] },
    { path: "goals/run-far.md", title: "Run far", areas: ["health"] },
  ]);
  assert.deepEqual((await a.call("GET", "/api/note-goals?path=people/alex-sample.md")).data.goals, []);
});

test("a missing note is 404 and a missing path is 400", async (t) => {
  const a = await api(t);
  const missing = await a.call("GET", "/api/note-goals?path=projects/nothing-here.md");
  const blank = await a.call("GET", "/api/note-goals");
  assert.deepEqual([missing.status, blank.status], [404, 400]);
});
