import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { priorityTodo } from "../src/todos/priority.ts";
import { ref } from "../src/todos/day-list.ts";
import { makeBrain } from "./fixture.ts";

const PATH = "projects/visit.md";

function brainWith(lines: string): string {
  const root = makeBrain();
  writeFileSync(
    join(root, PATH),
    `---\ntype: Project\ntitle: Sample visit\ndescription: A visit.\n---\n\n# To-dos\n\n${lines}\n`,
  );
  return root;
}

const file = (root: string) => readFileSync(join(root, PATH), "utf8");

test("high writes the priority token", () => {
  const root = brainWith("- [ ] Book the sample test");
  const r = priorityTodo(root, ref(PATH, "Book the sample test"), "high");
  assert.equal(r.line, "Priority high: Book the sample test \u00b7 undo");
  assert.match(file(root), /- \[ \] Book the sample test \u00b7 priority high\n/);
});

test("normal removes the priority token", () => {
  const root = brainWith("- [ ] Book the sample test \u00b7 priority high");
  const r = priorityTodo(root, ref(PATH, "Book the sample test"), "normal");
  assert.equal(r.line, "Priority normal: Book the sample test \u00b7 undo");
  assert.match(file(root), /- \[ \] Book the sample test\n/);
  assert.doesNotMatch(file(root), /priority/);
});

test("low writes the priority token", () => {
  const root = brainWith("- [ ] Book the sample test");
  const r = priorityTodo(root, ref(PATH, "Book the sample test"), "low");
  assert.equal(r.line, "Priority low: Book the sample test \u00b7 undo");
  assert.match(file(root), /- \[ \] Book the sample test \u00b7 priority low\n/);
});

test("other tokens on the line stay", () => {
  const root = brainWith("- [ ] Book the sample test \u00b7 due 2026-12-01");
  const r = priorityTodo(root, ref(PATH, "Book the sample test"), "high");
  assert.equal(r.line, "Priority high: Book the sample test \u00b7 undo");
  assert.match(
    file(root),
    /- \[ \] Book the sample test \u00b7 due 2026-12-01 \u00b7 priority high\n/,
  );
});

test("a missing to-do throws", () => {
  const root = brainWith("- [ ] Book the sample test");
  assert.throws(
    () => priorityTodo(root, ref(PATH, "Missing task"), "high"),
    /"Missing task" is not an open to-do in/,
  );
});
