import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { makeBrain } from "./fixture.ts";
import { fixFileNames, planFileNames } from "../src/core/file-names.ts";
import { undoLast } from "../src/core/log.ts";

function brainWithRenamedShed() {
  const root = makeBrain();
  const put = (path: string, text: string) => writeFileSync(join(root, path), text);
  put("projects/garden-shed.md", "---\ntype: Project\ntitle: Tool shed\nstatus: active\n---\n\n# Notes\n\nSee [the paint](../things/door-paint.md#colour).\n");
  put("things/door-paint.md", "---\ntype: Thing\ntitle: Door paint\n---\n\n# Notes\n\nFor [Tool shed](../projects/garden-shed.md#notes).\n");
  put("people/alex-sample.md", "---\ntype: Person\ntitle: Alex Sample\n---\n\n# Notes\n\nHelps with [the shed](../projects/garden-shed.md).\n");
  put("goals/run-far.md", "---\ntype: Goal\ntitle: Run a long way\nareas: [fitness]\n---\n\n# Targets\n");
  put("goals/warm-up.md", "---\ntype: Goal\ntitle: Warm up\nareas: [fitness]\n---\n\n# Targets\n\n# Related\n\n- [Run a long way](run-far.md)\n");
  put("journal/2026-11-14-quiet-day.md", "---\ntype: Journal\ntitle: Shed day\ndate: 2026-11-14\n---\n\nQuiet.\n");
  return root;
}

const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");

test("the plan lists each note whose file name differs from its title, and skips journals", () => {
  const root = brainWithRenamedShed();
  assert.deepEqual(planFileNames(root), {
    moves: [
      { from: "goals/run-far.md", to: "goals/run-a-long-way.md" },
      { from: "projects/garden-shed.md", to: "projects/tool-shed.md" },
    ],
    skipped: [],
  });
});

test("a dry run changes no file", () => {
  const root = brainWithRenamedShed();
  const result = fixFileNames(root, false);
  assert.deepEqual([result.wrote, existsSync(join(root, "projects/garden-shed.md"))], [false, true]);
});

test("write moves the files and fixes every link to them", () => {
  const root = brainWithRenamedShed();
  fixFileNames(root, true);
  assert.deepEqual(
    [
      existsSync(join(root, "projects/garden-shed.md")),
      read(root, "projects/tool-shed.md").includes("[the paint](../things/door-paint.md#colour)"),
      read(root, "things/door-paint.md").includes("[Tool shed](../projects/tool-shed.md#notes)"),
      read(root, "people/alex-sample.md").includes("[the shed](../projects/tool-shed.md)"),
      read(root, "goals/warm-up.md").includes("[Run a long way](run-a-long-way.md)"),
    ],
    [false, true, true, true, true],
  );
});

test("one undo puts every file back", () => {
  const root = brainWithRenamedShed();
  const before = read(root, "things/door-paint.md");
  fixFileNames(root, true);
  undoLast(root);
  assert.deepEqual(
    [existsSync(join(root, "projects/tool-shed.md")), existsSync(join(root, "projects/garden-shed.md")), read(root, "things/door-paint.md")],
    [false, true, before],
  );
});

test("a title whose file name is taken is skipped, not moved", () => {
  const root = brainWithRenamedShed();
  writeFileSync(join(root, "projects/tool-shed.md"), "---\ntype: Project\ntitle: Tool shed\n---\n");
  const result = fixFileNames(root, true);
  assert.deepEqual(
    [result.skipped, existsSync(join(root, "projects/garden-shed.md"))],
    [[{ from: "projects/garden-shed.md", to: "projects/tool-shed.md", why: "projects/tool-shed.md is taken" }], true],
  );
});
