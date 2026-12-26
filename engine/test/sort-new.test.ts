import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { withApi } from "./api-helpers.ts";

const ALEX = "people/alex-sample.md";
const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");

test("sort into a new person makes the note and files the capture as one change that one undo takes back", () => withApi(async (a) => {
  const cap = await a.call("POST", "/api/inbox", { client_id: "n1", text: "ask Sam about the cottage dates" });
  const capText = read(a.root, cap.data.path);
  const sorted = await a.call("POST", "/api/sort", { path: cap.data.path, new: { type: "Person", name: "  Sam   Lee " }, when: "someday" });
  assert.equal(sorted.status, 200);
  assert.deepEqual(sorted.data.filed, [sorted.data.into]);
  assert.match(sorted.data.into, /^people\/sam-lee/);
  assert.match(read(a.root, sorted.data.into), /^title: Sam Lee$/m);
  assert.match(read(a.root, sorted.data.into), /- \[ \] ask Sam about the cottage dates · someday/);
  assert.equal(existsSync(join(a.root, cap.data.path)), false);
  const log = await a.call("GET", "/api/log?n=2");
  assert.match(log.data.entries[0].msg, /^sorted inbox\//);
  assert.equal(log.data.entries[0].undoable, true);
  assert.doesNotMatch(log.data.entries[1].msg, /^created /);
  assert.equal((await a.call("POST", "/api/undo", {})).status, 200);
  assert.equal(existsSync(join(a.root, sorted.data.into)), false);
  assert.equal(read(a.root, cap.data.path), capText);
}));

test("sort into a new name that matches a note but for case or accents makes no copy", () => withApi(async (a) => {
  const cap = await a.call("POST", "/api/inbox", { client_id: "n3", text: "lend Alex the ladder" });
  const before = readdirSync(join(a.root, "people")).sort();
  const sorted = await a.call("POST", "/api/sort", { path: cap.data.path, new: { type: "Person", name: "alex sample" }, when: "someday" });
  assert.equal(sorted.data.into, ALEX);
  assert.deepEqual(readdirSync(join(a.root, "people")).sort(), before);
  assert.match(read(a.root, ALEX), /- \[ \] lend Alex the ladder · someday/);
  await a.call("POST", "/api/people", { name: "Zoë Marsh" });
  const second = await a.call("POST", "/api/inbox", { client_id: "n9", text: "send Zoe the photos" });
  const people = readdirSync(join(a.root, "people")).sort();
  const again = await a.call("POST", "/api/sort", { path: second.data.path, new: { type: "Person", name: "Zoe Marsh" }, when: "someday" });
  assert.deepEqual(readdirSync(join(a.root, "people")).sort(), people);
  assert.match(read(a.root, again.data.into), /- \[ \] send Zoe the photos · someday/);
}));

test("sorting the same capture twice is 404 the second time and leaves one new note", () => withApi(async (a) => {
  const cap = await a.call("POST", "/api/inbox", { client_id: "n8", text: "ask Sam about the cottage dates" });
  const body = { path: cap.data.path, new: { type: "Person", name: "Sam Lee" }, when: "someday" };
  const first = await a.call("POST", "/api/sort", body);
  const again = await a.call("POST", "/api/sort", body);
  assert.deepEqual([first.status, again.status], [200, 404]);
  assert.deepEqual(readdirSync(join(a.root, "people")).filter((f) => f.startsWith("sam-lee")), [first.data.into.split("/")[1]]);
}));

test("sort with a new subject refuses a bad name, a bad kind, a second target, a journal note and a helper", () => withApi(async (a) => {
  const agent = (await a.call("POST", "/api/agent-token", {})).data.token as string;
  const cap = await a.call("POST", "/api/inbox", { client_id: "n4", text: "ask Sam about the cottage dates" });
  const journal = await a.call("POST", "/api/journal", { date: "2026-11-14", text: "Quiet day at the shed.", created_at: "2026-11-14T10:00:00" });
  const before = readdirSync(join(a.root, "people")).sort();
  const sam = { type: "Person", name: "Sam Lee" };
  const sort = async (body: object, auth?: string) => (await a.call("POST", "/api/sort", { path: cap.data.path, when: "someday", ...body }, auth)).status;
  assert.deepEqual(
    {
      empty: await sort({ new: { type: "Person", name: "   " } }),
      long: await sort({ new: { type: "Person", name: "S".repeat(81) } }),
      kind: await sort({ new: { type: "Capture", name: "Sam Lee" } }),
      into: await sort({ new: sam, into: ALEX }),
      bits: await sort({ new: sam, bits: [{ into: ALEX, when: "someday" }] }),
      journal: await sort({ new: sam, path: journal.data.path }),
      helper: await sort({ new: sam }, agent),
    },
    { empty: 400, long: 400, kind: 400, into: 400, bits: 400, journal: 400, helper: 400 },
  );
  assert.deepEqual(readdirSync(join(a.root, "people")).sort(), before);
  assert.equal(existsSync(join(a.root, cap.data.path)), true);
  assert.equal(await sort({ new: { type: "Person", name: "S".repeat(80) } }), 200);
}));
