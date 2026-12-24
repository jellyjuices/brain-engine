import { test } from "node:test";
import assert from "node:assert/strict";
import { entryLine } from "../shared/line/note-line.ts";

test("entry line: a whole text keeps its lines under one dated bullet", () => {
  assert.equal(entryLine("2026-11-14", "  Gift ideas:\r\n- a mug  \n\n- tea\n", true), "- 2026-11-14 · Gift ideas:\n  - a mug\n\n  - tea");
});

test("entry line: a text that is not whole goes on one line", () => {
  assert.equal(entryLine("2026-11-14", " Likes tea, \n  not coffee. ", false), "- 2026-11-14 · Likes tea, not coffee.");
});
