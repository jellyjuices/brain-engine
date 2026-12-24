import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { groupOf, loopsIn as readLoops } from "../shared/todos/index.ts";
import { dayList } from "../src/todos/day-list.ts";
import { completeLoop, loopsIn } from "../src/todos/todos.ts";
import { readNote } from "../src/core/files.ts";
import { makeBrain } from "./fixture.ts";

const body = [
  "# To-dos",
  "",
  "- [ ] 2026-01-05 Call @Robin · priority high",
  "  - [ ] Nested step · due 2026-01-06",
  "```",
  "- [ ] In a code block",
  "```",
  "- [x] Sent it · done 2026-01-02",
  "",
  "# Notes",
  "",
  "- [ ] Not a to-do section",
  "",
].join("\n");

test("the engine reads the same to-dos as the app, with typed dates and names", () => {
  const root = makeBrain();
  writeFileSync(join(root, "areas/health.md"), `---\ntype: Area\ntitle: Health\ndescription: Health.\n---\n\n${body}`);
  const engine = loopsIn(readNote(root, "areas/health.md"));
  const shared = readLoops({ path: "areas/health.md", title: "Health", body });
  assert.deepEqual(engine.map(({ area, ...l }) => l), shared.map(({ line, ...l }) => l));
  assert.deepEqual(engine.map((l) => [l.text, l.due, l.with, l.priority, l.doneAt]), [
    ["2026-01-05 Call @Robin", "2026-01-05", ["Robin"], "high", undefined],
    ["In a code block", undefined, undefined, undefined, undefined],
    ["Sent it", undefined, undefined, undefined, "2026-01-02"],
  ]);
  assert.equal(dayList(root).find((i) => i.text === "2026-01-05 Call @Robin")?.group, "overdue");
});

test("a repeat with only a typed date rolls from today, as the written line does", () => {
  const root = makeBrain();
  writeFileSync(join(root, "areas/health.md"), "---\ntype: Area\ntitle: Health\ndescription: Health.\n---\n\n# To-dos\n\n- [ ] Water 2020-01-01 · every week\n");
  const done = completeLoop(root, "Water");
  assert.match(readNote(root, "areas/health.md").body, new RegExp(`- \\[ \\] Water 2020-01-01 · due ${done.next} · every week`));
});

test("a day group comes from the date first, then from waiting", () => {
  assert.equal(groupOf("2026-01-01", "waiting", "2026-01-02"), "overdue");
  assert.equal(groupOf("2026-01-02", undefined, "2026-01-02"), "today");
  assert.equal(groupOf(undefined, "waiting", "2026-01-02"), "waiting");
  assert.equal(groupOf("2026-01-03", undefined, "2026-01-02"), undefined);
});
