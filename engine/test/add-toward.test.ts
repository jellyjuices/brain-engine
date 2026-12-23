import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { withApi } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";
import { saveItem } from "../src/capture/pull.ts";

const SHED = "projects/garden-shed.md";
const RUN = "goals/run.md";
const LINK = "toward [Run 10 km](../goals/run.md)";
const file = (root: string, path: string) => readFileSync(join(root, path), "utf8");
const lines = (root: string, path: string, words: string) => file(root, path).split("\n").filter((l) => l.includes(words));

function goal(root: string) {
  mkdirSync(join(root, "goals"), { recursive: true });
  writeFileSync(join(root, RUN), "---\ntype: Goal\ntitle: Run 10 km\ndescription: Run.\n---\n\n# To-dos\n");
}

test("an inbox add keeps its goal and each to-do sorted from it links to it", () =>
  withApi(async (a) => {
    goal(a.root);
    const held = await a.call("POST", "/api/inbox", { client_id: "g1", text: "Buy shoes", toward: RUN });
    assert.ok(file(a.root, held.data.path).includes(`toward: ${RUN}`));
    const bits = [
      { into: SHED, when: "2026-12-01", text: "Buy shoes" },
      { into: SHED, when: "2026-12-02", text: "Buy socks" },
    ];
    await a.call("POST", "/api/sort", { path: held.data.path, bits });
    assert.deepEqual(lines(a.root, SHED, "Buy s"), [`- [ ] Buy shoes · ${LINK} · due 2026-12-01`, `- [ ] Buy socks · ${LINK} · due 2026-12-02`]);
  }));

test("a to-do saved in the goal itself has no toward link", () =>
  withApi(async (a) => {
    goal(a.root);
    const held = await a.call("POST", "/api/inbox", { client_id: "g2", text: "Buy shoes", toward: RUN });
    await a.call("POST", "/api/sort", { path: held.data.path, into: RUN, when: "2026-12-01" });
    assert.deepEqual(lines(a.root, RUN, "Buy shoes"), ["- [ ] Buy shoes · due 2026-12-01"]);
  }));

test("an add that files at once writes the link and keeps the place it was sent to", () =>
  withApi(async (a) => {
    goal(a.root);
    const result = saveItem(a.root, { client_id: "g3", text: "Buy shoes", into: SHED, kind: "todo", toward: RUN });
    assert.deepEqual([result.path, lines(a.root, SHED, "Buy shoes")[0]?.includes(LINK)], [SHED, true]);
  }));

test("a toward that is not a goal is left out", () => {
  const root = makeBrain();
  const result = saveItem(root, { client_id: "g4", text: "Buy shoes", toward: "areas/general.md" }, undefined, true);
  assert.ok(!file(root, result.path!).includes("toward"));
});
