import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, unlinkSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { withApi } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";
import { saveItem } from "../src/capture/pull.ts";

const SHED = "projects/garden-shed.md";
const ROOF = "resources/roof-quote.md";
const file = (root: string, path: string) => readFileSync(join(root, path), "utf8");
const todoLines = (root: string) => file(root, SHED).split("\n").filter((l) => l.includes("Call the roofer"));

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
    assert.ok(lines.length === 1, "expected one line");
    assert.ok(lines[0].includes("from [Roof quote](../resources/roof-quote.md)"));
  }));

test("an inbox add without from writes no link when sorted", () =>
  withApi(async (a) => {
    const held = await a.call("POST", "/api/inbox", { client_id: "f2", text: "Call the roofer" });
    await a.call("POST", "/api/sort", { path: held.data.path, into: SHED, when: "2026-12-01" });
    const lines = todoLines(a.root);
    assert.ok(lines.length === 1, "expected one line");
    assert.ok(!lines[0].includes("from"));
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
