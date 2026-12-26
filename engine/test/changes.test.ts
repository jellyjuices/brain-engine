import test from "node:test";
import assert from "node:assert/strict";
import { originOf, buildChanges } from "../shared/ask/changes.ts";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { changesRoute } from "../src/interface/server-reads.ts";
import { makeBrain } from "./fixture.ts";
import { type Ctx } from "../src/interface/server-context.ts";

const ORIGINS = [
  { name: "helper for a line ending with · by <model>", lines: ["some text · by qwen", "more text · by gpt"], origin: "helper" },
  { name: "file for a line with a Markdown link into sources/", lines: ["see [link](sources/foo.md)", "text [ref](sources/bar.md) more"], origin: "file" },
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

function makeCtx(root: string, path: string | null): Ctx {
  const url = new URL("http://localhost/api/changes");
  if (path) url.searchParams.set("path", path);
  return {
    root,
    url,
    body: {},
    caller: "test",
  } as unknown as Ctx;
}

test("changesRoute gives a subject's lines, since and after, and refuses a missing or unknown path", () => {
  const root = makeBrain();
  const notePath = "topics/sleep.md";
  writeFileSync(
    join(root, notePath),
    "---\ntype: Topic\ntitle: Sleep\ndescription: Sleep.\n---\n\n# Notes\n\n- 2026-01-01 · Started tracking sleep.\n- 2026-01-05 · by qwen · Added tips.\n- 2026-01-10 · Better routine.\n",
  );
  const result = changesRoute(makeCtx(root, notePath));
  assert.deepEqual([result.lines[0].date, result.since, result.after], ["2026-01-10", "2026-01-10", 0]);
  assert.throws(() => changesRoute(makeCtx(root, null)), { status: 400 });
  assert.throws(() => changesRoute(makeCtx(root, "nonexistent.md")), { status: 404 });
});
