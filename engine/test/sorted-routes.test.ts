import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { apiBrain, apiFor, type Api } from "./api-helpers.ts";

const SHED = "projects/garden-shed.md";
const ALEX = "people/alex-sample.md";
const CHECKED = {
  client_id: "s1-c",
  text: "The gate latch is loose · check",
  into: SHED,
  kind: "fact",
};

async function filed(api: Api) {
  const added = await api.call("POST", "/api/add", {
    client_id: "s1-a",
    text: "tomorrow: call the roofer",
    into: SHED,
  });
  assert.equal(added.status, 200);
  const note = await api.call("POST", "/api/add", {
    client_id: "s1-b",
    text: "The shed door sticks",
    into: SHED,
    kind: "fact",
  });
  assert.equal(note.status, 200);
}

const sortedLines = async (api: Api) =>
  (await api.call("GET", "/api/sorted")).data.subjects[0].lines as {
    kind: string;
    line: string;
    text: string;
    check: boolean;
  }[];
const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");

test("S1: sorted lists filed lines by subject with kind and check", async (t) => {
  const api = await apiFor(t);
  await filed(api);
  await api.call("POST", "/api/add", CHECKED);
  const res = await api.call("GET", "/api/sorted");
  assert.equal(res.status, 200);
  assert.equal(res.data.subjects.length, 1);
  assert.deepEqual((await sortedLines(api)).map((l) => `${l.kind}:${l.check}`).sort(), [
    "fact:false",
    "fact:true",
    "to-do:false",
  ]);
});

test("S1: move-line moves a line, logs, and undoes", async (t) => {
  const api = await apiFor(t);
  await filed(api);
  const todo = (await sortedLines(api)).find((l) => l.kind === "to-do")!;
  const moved = await api.call("POST", "/api/move-line", {
    path: SHED,
    line: todo.line,
    into: ALEX,
  });
  assert.equal(moved.status, 200);
  assert.ok(moved.data.undo_id);
  assert.match(read(api.root, ALEX), /call the roofer/);
  assert.doesNotMatch(read(api.root, SHED), /call the roofer/);
  const sorted = (await api.call("GET", "/api/sorted")).data;
  assert.ok(sorted.subjects.some((s: { path: string }) => s.path === ALEX));
  const log = await api.call("GET", "/api/log");
  assert.match(
    log.data.entries?.[0]?.msg ?? JSON.stringify(log.data),
    /moved to people\/alex-sample\.md/,
  );
  const undone = await api.call("POST", "/api/undo", { id: moved.data.undo_id });
  assert.equal(undone.status, 200);
  assert.match(read(api.root, SHED), /call the roofer/);
  assert.doesNotMatch(read(api.root, ALEX), /call the roofer/);
});

test("S1: moving a line that carries check clears the mark, and undo puts it back", async (t) => {
  const api = await apiFor(t);
  await api.call("POST", "/api/add", CHECKED);
  const unsure = (await sortedLines(api))[0];
  const moved = await api.call("POST", "/api/move-line", {
    path: SHED,
    line: unsure.line,
    into: ALEX,
  });
  assert.equal(moved.status, 200);
  assert.doesNotMatch(read(api.root, ALEX), /check/);
  await api.call("POST", "/api/undo", { id: moved.data.undo_id });
  assert.match(read(api.root, SHED), /The gate latch is loose · check/);
});

const BAD_MOVES: [string, (line: string) => Record<string, unknown>, number, RegExp][] = [
  [
    "a line that is not in the note",
    () => ({ path: SHED, line: "- [ ] not here", into: ALEX }),
    400,
    /not in/,
  ],
  ["the same subject", (line) => ({ path: SHED, line, into: SHED }), 400, /already/],
  [
    "a path with ../",
    (line) => ({ path: "projects/../people/alex-sample.md", line, into: ALEX }),
    400,
    /not valid/,
  ],
  ["an absolute path", (line) => ({ path: "/etc/passwd.md", line, into: ALEX }), 400, /not valid/],
  ["a missing into", (line) => ({ path: SHED, line }), 400, /Missing "into"/],
  ["a blank line", () => ({ path: SHED, line: "", into: ALEX }), 400, /Missing "line"/],
  [
    "a target note that does not exist",
    (line) => ({ path: SHED, line, into: "people/nobody.md" }),
    404,
    /No note/,
  ],
];

for (const [name, body, status, message] of BAD_MOVES) {
  test(`S1: move-line with ${name} is ${status} and changes nothing`, async (t) => {
    const api = await apiFor(t);
    await filed(api);
    const line = (await sortedLines(api)).find((l) => l.kind === "to-do")!.line;
    const before = read(api.root, SHED);
    const res = await api.call("POST", "/api/move-line", body(line));
    assert.deepEqual(
      { status: res.status, error: res.data.error },
      { status, error: res.data.error },
    );
    assert.match(res.data.error, message);
    assert.equal(read(api.root, SHED), before);
  });
}

test("S1: undoing a move restores a relative link as it was", async (t) => {
  const root = apiBrain();
  writeFileSync(
    join(root, "projects/pergola.md"),
    "---\ntype: Project\ntitle: Pergola\ndescription: A shade frame.\n---\n\n# To-dos\n\n# Notes\n",
  );
  const api = await apiFor(t, root);
  await api.call("POST", "/api/add", {
    client_id: "s1-d",
    text: "tomorrow: stain the Pergola rails",
    into: SHED,
  });
  const linked = (await sortedLines(api)).find((l) => l.text === "stain the Pergola rails")!;
  assert.match(linked.line, /\]\(pergola\.md\)/);
  const moved = await api.call("POST", "/api/move-line", {
    path: SHED,
    line: linked.line,
    into: ALEX,
  });
  assert.match(read(root, ALEX), /\]\(\.\.\/projects\/pergola\.md\)/);
  await api.call("POST", "/api/undo", { id: moved.data.undo_id });
  assert.match(read(root, SHED), /stain the Pergola rails.*\]\(pergola\.md\)/);
});

test("T1: /api/retag is gone", async (t) => {
  const api = await apiFor(t);
  assert.equal(
    (await api.call("POST", "/api/retag", { path: SHED, line: "x", tag: "home" })).status,
    404,
  );
});

test("S16: delete-line deletes a fact line, logs, and undoes", async (t) => {
  const api = await apiFor(t);
  const added = await api.call("POST", "/api/add", {
    client_id: "d1",
    text: "The roof is cedar",
    into: SHED,
    kind: "fact",
  });
  assert.equal(added.status, 200);
  const factLine = (await sortedLines(api)).find((l) => l.text === "The roof is cedar")!.line;
  const del = await api.call("POST", "/api/delete-line", { path: SHED, line: factLine });
  assert.equal(del.status, 200);
  assert.ok(del.data.undo_id);
  assert.doesNotMatch(read(api.root, SHED), /The roof is cedar/);
  const log = await api.call("GET", "/api/log");
  assert.match(
    log.data.entries?.[0]?.msg ?? JSON.stringify(log.data),
    /deleted from projects\/garden-shed\.md/,
  );
  const undo = await api.call("POST", "/api/undo", { id: del.data.undo_id });
  assert.equal(undo.status, 200);
  assert.match(read(api.root, SHED), /The roof is cedar/);
});

const BAD_DELETES: [string, (todoLine: string) => string, RegExp][] = [
  ["a to-do line", (todoLine) => todoLine, /delete_todo/],
  ["a line not in the note", () => "- 2026-01-01 · not here", /not in/],
];

for (const [name, lineFor, message] of BAD_DELETES) {
  test(`S16: delete-line refuses ${name} and changes nothing`, async (t) => {
    const api = await apiFor(t);
    await filed(api);
    const todoLine = (await sortedLines(api)).find((l) => l.kind === "to-do")!.line;
    const before = read(api.root, SHED);
    const res = await api.call("POST", "/api/delete-line", { path: SHED, line: lineFor(todoLine) });
    assert.equal(res.status, 400);
    assert.match(res.data.error, message);
    assert.equal(read(api.root, SHED), before);
  });
}

test("S16: delete-line refuses a line in an inbox capture", async (t) => {
  const api = await apiFor(t);
  const cap = await api.call("POST", "/api/add", {
    client_id: "s16-c",
    text: "The garden gate squeaks",
  });
  assert.equal(cap.status, 200);
  const before = read(api.root, cap.data.path);
  const res = await api.call("POST", "/api/delete-line", {
    path: cap.data.path,
    line: "- 2026-01-01 · The garden gate squeaks",
  });
  assert.equal(res.status, 400);
  assert.match(res.data.error, /filed note/);
  assert.equal(read(api.root, cap.data.path), before);
});

test("S16: delete-line deletes a dated line outside # Notes", async (t) => {
  const api = await apiFor(t);
  const otherPath = "projects/garden-shed-other.md";
  const otherBody =
    "---\ntitle: Garden Shed Other\n---\n# Other\n- 2026-01-02 · The roof is cedar\n";
  writeFileSync(join(api.root, otherPath), otherBody);
  const res = await api.call("POST", "/api/delete-line", {
    path: otherPath,
    line: "- 2026-01-02 · The roof is cedar",
  });
  assert.equal(res.status, 200);
  assert.ok(res.data.undo_id);
  assert.doesNotMatch(read(api.root, otherPath), /The roof is cedar/);
  const undo = await api.call("POST", "/api/undo", { id: res.data.undo_id });
  assert.equal(undo.status, 200);
  assert.match(read(api.root, otherPath), /The roof is cedar/);
});
