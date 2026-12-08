import test from "node:test";
import assert from "node:assert/strict";
import { originOf, buildChanges } from "../shared/ask/changes.ts";

test("originOf returns helper for a line ending with · by <model>", () => {
  assert.equal(originOf("some text · by qwen"), "helper");
  assert.equal(originOf("more text · by gpt"), "helper");
});

test("originOf returns file for a line with a Markdown link into sources/", () => {
  assert.equal(originOf("see [link](sources/foo.md)"), "file");
  assert.equal(originOf("text [ref](sources/bar.md) more"), "file");
});

test("originOf returns you for all other lines", () => {
  assert.equal(originOf("plain text"), "you");
  assert.equal(originOf("no special markers here"), "you");
});

test("buildChanges returns since and after from a mixed list", () => {
  const result = buildChanges([
    { date: "2026-12-05", text: "x · by qwen", path: "a.md" },
    { date: "2026-12-01", text: "mine", path: "a.md" },
  ]);
  assert.equal(result.since, "2026-12-01");
  assert.equal(result.after, 1);
});

test("buildChanges returns empty since and after for an empty list", () => {
  const result = buildChanges([]);
  assert.equal(result.since, "");
  assert.equal(result.after, 0);
  assert.equal(result.lines.length, 0);
});

test("buildChanges returns empty since and after when there is no you line", () => {
  const result = buildChanges([
    { date: "2026-12-05", text: "x · by qwen", path: "a.md" },
    { date: "2026-12-04", text: "y · by gpt", path: "a.md" },
  ]);
  assert.equal(result.since, "");
  assert.equal(result.after, 0);
});
