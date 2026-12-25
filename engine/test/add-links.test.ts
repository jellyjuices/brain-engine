import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, writeFileSync, unlinkSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { withApi } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";
import { saveItem } from "../src/capture/pull.ts";

const SHED = "projects/garden-shed.md";
const ROOF = "resources/roof-quote.md";
const file = (root: string, path: string) => readFileSync(join(root, path), "utf8");
const todoLines = (root: string) => file(root, SHED).split("\n").filter((l) => l.includes("Call the roofer"));

test("POST /api/add with from writes a link back to the source note", () =>
  withApi(async (a) => {
    writeFileSync(join(a.root, ROOF), "---\ntype: Resource\ntitle: Roof quote\n---\n\nA quote from the roofer.\n");
    await a.call("POST", "/api/add", { client_id: "f1", text: "Call the roofer", into: SHED, kind: "todo", from: ROOF });
    const lines = todoLines(a.root);
    assert.equal(lines.length, 1);
    assert.ok(lines[0].includes("[Roof quote]"), "the line should hold the link to the resource");
    assert.ok(lines[0].includes("../resources/roof-quote.md"), "the link should use the real relative path");
  }));

test("POST /api/add with from that does not exist is 404 and writes nothing", () =>
  withApi(async (a) => {
    const r = await a.call("POST", "/api/add", { client_id: "f3", text: "Call the roofer", into: SHED, kind: "todo", from: "resources/missing.md" });
    assert.equal(r.status, 404);
    assert.deepEqual(todoLines(a.root), []);
  }));

test("an inbox add keeps from until it is sorted into a to-do", () =>
  withApi(async (a) => {
    const roofPath = join(a.root, ROOF);
    if (!existsSync(roofPath)) {
      mkdirSync(join(a.root, "resources"), { recursive: true });
      writeFileSync(roofPath, "---\ntype: Note\ntitle: Roof quote\n---\n\nRoof quote details.");
    }
    const held = await a.call("POST", "/api/inbox", { client_id: "f1", text: "Call the roofer", from: ROOF });
    const inboxFile = file(a.root, held.data.path);
    assert.ok(inboxFile.includes("from: resources/roof-quote.md"));
    await a.call("POST", "/api/sort", { path: held.data.path, into: SHED, when: "2026-12-01" });
    const lines = todoLines(a.root);
    assert.deepEqual(lines, ["- [ ] Call the roofer · due 2026-12-01 · from [Roof quote](../resources/roof-quote.md)"]);
  }));

test("a missing resource note produces no link", () =>
  withApi(async (a) => {
    const roofPath = join(a.root, ROOF);
    mkdirSync(join(a.root, "resources"), { recursive: true });
    writeFileSync(roofPath, "---\ntype: Note\ntitle: Roof quote\n---\n\nRoof quote details.");
    const held = await a.call("POST", "/api/inbox", { client_id: "f3", text: "Call the roofer", from: ROOF });
    unlinkSync(roofPath);
    await a.call("POST", "/api/sort", { path: held.data.path, into: SHED, when: "2026-12-01" });
    const lines = todoLines(a.root);
    assert.ok(lines.length === 1, "expected one line");
    assert.ok(!lines[0].includes("from"));
  }));

test("saveItem with a missing from note saves no from", () => {
  const root = makeBrain();
  mkdirSync(join(root, "resources"), { recursive: true });
  const result = saveItem(root, { client_id: "f2", text: "Ask about gutters", from: "resources/missing.md" }, undefined, true);
  assert.equal(result.saved, "inbox");
  const inboxFile = readFileSync(join(root, result.path!), "utf8");
  assert.ok(!inboxFile.includes("from:"));
});

const RUN = "goals/run.md";
const LINK = "toward [Run 10 km](../goals/run.md)";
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
