import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { withApi } from "./api-helpers.ts";

const SHED = "projects/garden-shed.md";
const file = (root: string, path: string) => readFileSync(join(root, path), "utf8");
const todoLines = (root: string) => file(root, SHED).split("\n").filter((l) => l.includes("Call the roofer"));

const cases = [
  { name: "high", priority: "high", line: "- [ ] Call the roofer · priority high" },
  { name: "low", priority: "low", line: "- [ ] Call the roofer · priority low" },
  { name: "no", priority: undefined, line: "- [ ] Call the roofer" },
];

for (const c of cases) {
  test(`add with ${c.name} priority writes the to-do line in the shared format`, () =>
    withApi(async (a) => {
      await a.call("POST", "/api/add", { client_id: "p1", text: "Call the roofer", kind: "todo", into: SHED, priority: c.priority });
      assert.deepEqual(todoLines(a.root), [c.line]);
    }));
}

for (const route of ["/api/add", "/api/inbox"]) {
  test(`${route} with a priority it does not know is 400 and writes nothing`, () =>
    withApi(async (a) => {
      const r = await a.call("POST", route, { client_id: "p2", text: "Call the roofer", kind: "todo", into: SHED, priority: "urgent" });
      assert.deepEqual([r.status, todoLines(a.root)], [400, []]);
    }));
}

test("an inbox add keeps its priority until it is sorted into a to-do", () =>
  withApi(async (a) => {
    const held = await a.call("POST", "/api/inbox", { client_id: "p3", text: "Call the roofer", priority: "high" });
    await a.call("POST", "/api/sort", { path: held.data.path, into: SHED, when: "2026-12-01" });
    assert.deepEqual(todoLines(a.root), ["- [ ] Call the roofer · due 2026-12-01 · priority high"]);
  }));
