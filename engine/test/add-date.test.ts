import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { withApi } from "./api-helpers.ts";
import { splitPrefix } from "../src/capture/file.ts";

const SHED = "projects/garden-shed.md";
const roofer = (root: string) =>
  readFileSync(join(root, SHED), "utf8").split("\n").filter((l) => l.includes("Call the roofer"));

for (const route of ["/api/add", "/api/inbox"]) {
  for (const [name, text] of [
    ["a space after the colon", "2026-12-12: Call the roofer"],
    ["no space after the colon", "2026-12-12:Call the roofer"],
  ] as const) {
    test(`${route} with a home and a date prefix with ${name} files the to-do with its due date`, () =>
      withApi(async (a) => {
        await a.call("POST", route, { client_id: "d1", text, kind: "todo", into: SHED });
        assert.deepEqual(roofer(a.root), ["- [ ] Call the roofer · due 2026-12-12"]);
      }));
  }
}

test("a date prefix is read with or without a space after the colon", () => {
  assert.deepEqual(splitPrefix("2026-12-12:Call the roofer").when?.due, "2026-12-12");
  assert.equal(splitPrefix("2026-12-12:Call the roofer").text, "Call the roofer");
  assert.equal(splitPrefix("tomorrow:Call the roofer").text, "Call the roofer");
});

test("a word that is not a day keeps its colon", () => {
  assert.equal(splitPrefix("Roofer:call them").text, "Roofer:call them");
  assert.equal(splitPrefix("https://example.com").text, "https://example.com");
});

test("an inbox add with a date prefix keeps its date when it is sorted as a dated to-do", () =>
  withApi(async (a) => {
    const held = await a.call("POST", "/api/inbox", { client_id: "d2", text: "2026-12-12: Call the roofer" });
    await a.call("POST", "/api/sort", { path: held.data.path, into: SHED, when: "2026-12-01" });
    assert.deepEqual(roofer(a.root), ["- [ ] Call the roofer · due 2026-12-12"]);
  }));
