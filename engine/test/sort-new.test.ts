import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { withApi } from "./api-helpers.ts";

const ALEX = "people/alex-sample.md";
const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");

test("sort into a new person makes the note and files the capture in one change", () => withApi(async (a) => {
  const cap = await a.call("POST", "/api/inbox", { client_id: "n1", text: "ask Sam about the cottage dates" });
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
}));

test("one undo takes back the new note and the sort", () => withApi(async (a) => {
  const cap = await a.call("POST", "/api/inbox", { client_id: "n2", text: "ask Sam about the cottage dates" });
  const capText = read(a.root, cap.data.path);
  const sorted = await a.call("POST", "/api/sort", { path: cap.data.path, new: { type: "Person", name: "Sam Lee" }, when: "someday" });
  assert.equal((await a.call("POST", "/api/undo", {})).status, 200);
  assert.equal(existsSync(join(a.root, sorted.data.into)), false);
  assert.equal(read(a.root, cap.data.path), capText);
  assert.equal((await a.call("GET", "/api/unsorted")).data.count, 1);
}));

test("sort into a new name that matches a note of the same kind makes no copy", () => withApi(async (a) => {
  const cap = await a.call("POST", "/api/inbox", { client_id: "n3", text: "lend Alex the ladder" });
  const before = readdirSync(join(a.root, "people")).sort();
  const sorted = await a.call("POST", "/api/sort", { path: cap.data.path, new: { type: "Person", name: "alex sample" }, when: "someday" });
  assert.equal(sorted.data.into, ALEX);
  assert.deepEqual(readdirSync(join(a.root, "people")).sort(), before);
  assert.match(read(a.root, ALEX), /- \[ \] lend Alex the ladder · someday/);
}));

const REFUSED: [string, (path: string) => Record<string, unknown>][] = [
  ["an empty name", (path) => ({ path, new: { type: "Person", name: "   " }, when: "someday" })],
  ["a kind that is not a subject", (path) => ({ path, new: { type: "Capture", name: "Sam Lee" }, when: "someday" })],
  ["a new subject and an into", (path) => ({ path, new: { type: "Person", name: "Sam Lee" }, into: ALEX, when: "someday" })],
];

for (const [name, body] of REFUSED) {
  test(`sort with ${name} is 400 and changes nothing`, () => withApi(async (a) => {
    const cap = await a.call("POST", "/api/inbox", { client_id: "n4", text: "ask Sam about the cottage dates" });
    const before = readdirSync(join(a.root, "people")).sort();
    assert.equal((await a.call("POST", "/api/sort", body(cap.data.path))).status, 400);
    assert.deepEqual(readdirSync(join(a.root, "people")).sort(), before);
    assert.equal(existsSync(join(a.root, cap.data.path)), true);
  }));
}

const LONG_NAME = "S".repeat(81);
const BORDER_NAME = "S".repeat(80);

test("sort with an 81 character name is 400, and 80 characters is accepted", () => withApi(async (a) => {
  const cap = await a.call("POST", "/api/inbox", { client_id: "n5", text: "ask Sam about the cottage dates" });
  const tooLong = await a.call("POST", "/api/sort", { path: cap.data.path, new: { type: "Person", name: LONG_NAME }, when: "someday" });
  const fits = await a.call("POST", "/api/sort", { path: cap.data.path, new: { type: "Person", name: BORDER_NAME }, when: "someday" });
  assert.deepEqual([tooLong.status, fits.status], [400, 200]);
}));

test("sort with new and bits is 400 and changes nothing", () => withApi(async (a) => {
  const cap = await a.call("POST", "/api/inbox", { client_id: "n6", text: "ask Sam about the cottage dates" });
  const before = readdirSync(join(a.root, "people")).sort();
  const bad = await a.call("POST", "/api/sort", { path: cap.data.path, new: { type: "Person", name: "Sam Lee" }, bits: [{ into: ALEX, when: "someday" }] });
  assert.equal(bad.status, 400);
  assert.deepEqual(readdirSync(join(a.root, "people")).sort(), before);
}));

test("sort of a journal note with a new subject is 400 and changes nothing", () => withApi(async (a) => {
  const j = await a.call("POST", "/api/journal", { date: "2026-11-14", text: "Quiet day at the shed.", created_at: "2026-11-14T10:00:00" });
  const before = readdirSync(join(a.root, "people")).sort();
  const bad = await a.call("POST", "/api/sort", { path: j.data.path, new: { type: "Person", name: "Sam Lee" }, when: "someday" });
  assert.equal(bad.status, 400);
  assert.deepEqual(readdirSync(join(a.root, "people")).sort(), before);
}));

test("a helper sending a new subject is 400 and changes nothing", () => withApi(async (a) => {
  const agent = (await a.call("POST", "/api/agent-token", {})).data.token as string;
  const cap = await a.call("POST", "/api/inbox", { client_id: "n7", text: "ask Sam about the cottage dates" });
  const before = readdirSync(join(a.root, "people")).sort();
  const bad = await a.call("POST", "/api/sort", { path: cap.data.path, new: { type: "Person", name: "Sam Lee" }, when: "someday" }, agent);
  assert.equal(bad.status, 400);
  assert.deepEqual(readdirSync(join(a.root, "people")).sort(), before);
  assert.equal(existsSync(join(a.root, cap.data.path)), true);
}));

test("sorting the same capture twice is 404 the second time and leaves one new note", () => withApi(async (a) => {
  const cap = await a.call("POST", "/api/inbox", { client_id: "n8", text: "ask Sam about the cottage dates" });
  const body = { path: cap.data.path, new: { type: "Person", name: "Sam Lee" }, when: "someday" };
  const first = await a.call("POST", "/api/sort", body);
  const again = await a.call("POST", "/api/sort", body);
  assert.deepEqual([first.status, again.status], [200, 404]);
  assert.deepEqual(readdirSync(join(a.root, "people")).filter((f) => f.startsWith("sam-lee")), [first.data.into.split("/")[1]]);
}));

test("sort into a new name that differs only by accents matches the note and makes no copy", () => withApi(async (a) => {
  await a.call("POST", "/api/people", { name: "Zoë Marsh" });
  const cap = await a.call("POST", "/api/inbox", { client_id: "n9", text: "send Zoe the photos" });
  const before = readdirSync(join(a.root, "people")).sort();
  const sorted = await a.call("POST", "/api/sort", { path: cap.data.path, new: { type: "Person", name: "Zoe Marsh" }, when: "someday" });
  assert.equal(sorted.status, 200);
  assert.deepEqual(readdirSync(join(a.root, "people")).sort(), before);
  assert.match(read(a.root, sorted.data.into), /- \[ \] send Zoe the photos · someday/);
}));
