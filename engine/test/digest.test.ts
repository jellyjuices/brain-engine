import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDigest, type DigestLine } from "../shared/ask/digest.ts";

const makeLine = (path: string, line: number, date: string | null = null): DigestLine => ({ path, line, date, origin: "Topic", title: "Kiln", text: `Line ${line}` });
const places = (lines: DigestLine[]) => lines.map((l) => `${l.path}:${l.line}`);

test("buildDigest keeps the order of the groups, so facts come before search hits", () => {
  const facts = [makeLine("people/robin.md", 5)];
  const found = [makeLine("journal/2026-10-30.md", 8, "2026-10-30")];
  assert.deepEqual(places(buildDigest([facts, found], 8)), ["people/robin.md:5", "journal/2026-10-30.md:8"]);
});

test("buildDigest keeps a line with no date", () => {
  assert.deepEqual(buildDigest([[makeLine("people/robin.md", 5)]], 8), [makeLine("people/robin.md", 5)]);
});

test("buildDigest lists a line one time when two groups hold it", () => {
  const same = makeLine("people/robin.md", 5);
  assert.deepEqual(places(buildDigest([[same], [same, makeLine("people/robin.md", 6)]], 8)), ["people/robin.md:5", "people/robin.md:6"]);
});

test("buildDigest stops at the limit", () => {
  const many = Array.from({ length: 10 }, (_, i) => makeLine("topics/kiln.md", i + 1));
  assert.equal(buildDigest([many], 8).length, 8);
});
