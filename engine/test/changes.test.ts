import test from "node:test";
import assert from "node:assert/strict";
import { originOf, buildChanges } from "../shared/ask/changes.ts";

const ORIGINS = [
  { name: "helper for a line ending with · by <model>", lines: ["some text · by qwen", "more text · by gpt"], origin: "helper" },
  { name: "file for a line with a Markdown link into sources/", lines: ["see [link](sources/foo.md)", "text [ref](sources/bar.md) more"], origin: "file" },
  { name: "file for a link into sources/ from a note in a folder", lines: ["New address · from [Letter](../sources/letter.md)", "See [Invite](../../sources/invite.md)"], origin: "file" },
  { name: "you for all other lines", lines: ["plain text", "no special markers here"], origin: "you" },
];

for (const c of ORIGINS) {
  test(`originOf returns ${c.name}`, () => {
    assert.deepEqual(c.lines.map(originOf), [c.origin, c.origin]);
  });
}

const BUILDS = [
  {
    name: "since and after from a mixed list",
    entries: [
      { date: "2026-12-05", text: "x · by qwen", path: "a.md" },
      { date: "2026-12-01", text: "mine", path: "a.md" },
    ],
    since: "2026-12-01",
    after: 1,
    lines: 2,
  },
  {
    name: "after 0 once the owner adds a line on the day of a helper line",
    entries: [
      { date: "2026-12-09", text: "x · by qwen", path: "a.md" },
      { date: "2026-12-09", text: "mine", path: "a.md" },
    ],
    since: "2026-12-09",
    after: 0,
    lines: 2,
  },
  { name: "empty since and after for an empty list", entries: [], since: "", after: 0, lines: 0 },
  {
    name: "empty since and after when there is no you line",
    entries: [
      { date: "2026-12-05", text: "x · by qwen", path: "a.md" },
      { date: "2026-12-04", text: "y · by gpt", path: "a.md" },
    ],
    since: "",
    after: 0,
    lines: 2,
  },
];

for (const c of BUILDS) {
  test(`buildChanges returns ${c.name}`, () => {
    const result = buildChanges(c.entries);
    assert.deepEqual({ since: result.since, after: result.after, lines: result.lines.length }, { since: c.since, after: c.after, lines: c.lines });
  });
}
