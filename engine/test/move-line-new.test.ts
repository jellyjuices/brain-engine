import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { apiFor, type Api } from "./api-helpers.ts";

const SHED = "projects/garden-shed.md";

async function datedLine(api: Api): Promise<string> {
  const added = await api.call("POST", "/api/add", { client_id: "p22a-a", text: "The shed door sticks", into: SHED, kind: "fact" });
  assert.equal(added.status, 200);
  const sorted = await api.call("GET", "/api/sorted");
  return sorted.data.subjects[0].lines[0].line;
}

test("P22a: move-line into a new subject makes the note, moves the line, and one undo takes both back", async (t) => {
  const api = await apiFor(t);
  const line = await datedLine(api);
  const moved = await api.call("POST", "/api/move-line", { path: SHED, line, new: { type: "Thing", name: "Shed door" } });
  assert.equal(moved.status, 200);
  const into = moved.data.into as string;
  assert.match(into, /^things\/shed-door/);
  assert.match(readFileSync(join(api.root, into), "utf8"), /title: Shed door[\s\S]*The shed door sticks/);
  assert.doesNotMatch(readFileSync(join(api.root, SHED), "utf8"), /The shed door sticks/);
  const undone = await api.call("POST", "/api/undo", { id: moved.data.undo_id });
  assert.equal(undone.status, 200);
  assert.equal(existsSync(join(api.root, into)), false);
  assert.match(readFileSync(join(api.root, SHED), "utf8"), /The shed door sticks/);
});

test("P22a: move-line with a new name that exists moves into that subject", async (t) => {
  const api = await apiFor(t);
  const line = await datedLine(api);
  const first = await api.call("POST", "/api/move-line", { path: SHED, line, new: { type: "Thing", name: "Shed door" } });
  const back = await api.call("POST", "/api/move-line", { path: first.data.into, line: first.data.line, into: SHED });
  assert.equal(back.status, 200);
  const again = await api.call("POST", "/api/move-line", { path: SHED, line: back.data.line, new: { type: "Thing", name: "shed  door" } });
  assert.equal(again.data.into, first.data.into);
});

test("P22a: move-line refuses new with into, and a bad kind, and changes nothing", async (t) => {
  const api = await apiFor(t);
  const line = await datedLine(api);
  const before = readFileSync(join(api.root, SHED), "utf8");
  const both = await api.call("POST", "/api/move-line", { path: SHED, line, into: SHED, new: { type: "Thing", name: "X" } });
  assert.equal(both.status, 400);
  const kind = await api.call("POST", "/api/move-line", { path: SHED, line, new: { type: "Lens", name: "X" } });
  assert.equal(kind.status, 400);
  assert.equal(readFileSync(join(api.root, SHED), "utf8"), before);
});
