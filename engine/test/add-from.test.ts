import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { withApi } from "./api-helpers.ts";

const SHED = "projects/garden-shed.md";
const RESOURCE = "resources/roof-quote.md";
const file = (root: string, path: string) => readFileSync(join(root, path), "utf8");
const todoLines = (root: string) => file(root, SHED).split("\n").filter((l) => l.includes("Call the roofer"));

test("POST /api/add with from writes a link back to the source note", () =>
  withApi(async (a) => {
    writeFileSync(join(a.root, RESOURCE), "---\ntype: Resource\ntitle: Roof quote\n---\n\nA quote from the roofer.\n");
    await a.call("POST", "/api/add", { client_id: "f1", text: "Call the roofer", into: SHED, kind: "todo", from: RESOURCE });
    const lines = todoLines(a.root);
    assert.equal(lines.length, 1);
    assert.ok(lines[0].includes("[Roof quote]"), "the line should hold the link to the resource");
    assert.ok(lines[0].includes("../resources/roof-quote.md"), "the link should use the real relative path");
  }));

test("POST /api/add with no from writes a line with no resource link", () =>
  withApi(async (a) => {
    await a.call("POST", "/api/add", { client_id: "f2", text: "Call the roofer", into: SHED, kind: "todo" });
    const lines = todoLines(a.root);
    assert.equal(lines.length, 1);
    assert.ok(!lines[0].includes("resources/"), "the line should have no resources link");
  }));

test("POST /api/add with from that does not exist is 404 and writes nothing", () =>
  withApi(async (a) => {
    const r = await a.call("POST", "/api/add", { client_id: "f3", text: "Call the roofer", into: SHED, kind: "todo", from: "resources/missing.md" });
    assert.equal(r.status, 404);
    assert.deepEqual(todoLines(a.root), []);
  }));
