import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { chunkNote } from "../shared/search/index.ts";
import { loadAll } from "../src/core/files.ts";
import { openTodoTexts } from "../src/helper/goal-lookup.ts";
import { allIssues } from "../src/reports/check-issues.ts";
import { goalLists, goalView } from "../src/reports/goals.ts";
import { withApi } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";

const LIFT = "goals/lift-more.md";
const ROWS = "- [ ] Squat\n  - [x] 275 lb × 8 · done 2026-10-18\n  - [ ] 285 lb × 8\n- [ ] Wear the green shirt";

const goalText = (targets: string) =>
  `---\ntype: Goal\ntitle: Lift more\ndescription: Get strong.\nwhy: To feel strong.\nstatus: active\nareas: [fitness]\n---\n\n# Why\n\n# Targets\n\n${targets}\n\n# To-dos\n\n- [ ] Buy a lifting belt\n\n# Wins\n\n# Notes\n`;

function brain(targets: string): string {
  const root = makeBrain();
  writeFileSync(join(root, LIFT), goalText(targets));
  return root;
}

const targetsOn = (targets: string) =>
  goalView(loadAll(brain(targets)), LIFT)!.targets.map((t) => [t.text, t.done, t.rows.map((r) => r.text)]);

test("a goal view gives each target its rows, with the date of a ticked row", () => {
  const view = goalView(loadAll(brain(ROWS)), LIFT)!;
  assert.deepEqual(view.targets, [
    { text: "Squat", done: false, path: LIFT, goal: LIFT, rows: [{ text: "275 lb × 8", done: true, doneAt: "2026-10-18" }, { text: "285 lb × 8", done: false }] },
    { text: "Wear the green shirt", done: false, path: LIFT, goal: LIFT, rows: [] },
  ]);
});

const handWritten = [
  { name: "a tab before a row", lines: "- [ ] Squat\n\t- [ ] 285 lb × 8", want: [["Squat", false, ["285 lb × 8"]]] },
  { name: "4 spaces before a row", lines: "- [ ] Squat\n    - [ ] 285 lb × 8", want: [["Squat", false, ["285 lb × 8"]]] },
  { name: "a blank line between rows", lines: "- [ ] Squat\n  - [ ] 285 lb × 8\n\n  - [ ] 300 lb × 8", want: [["Squat", false, ["285 lb × 8", "300 lb × 8"]]] },
  { name: "the same row words under 2 targets", lines: "- [ ] Squat\n  - [ ] 285 lb\n- [ ] Bench\n  - [ ] 285 lb", want: [["Squat", false, ["285 lb"]], ["Bench", false, ["285 lb"]]] },
  { name: "a link and a date in a row", lines: "- [ ] Squat\n  - [ ] 285 lb at [the gym](../places/gym.md) by 2027-03-01", want: [["Squat", false, ["285 lb at [the gym](../places/gym.md) by 2027-03-01"]]] },
  { name: "a deleted target with rows", lines: "- [ ] Squat\n  - [ ] 285 lb\n- [x] Bench · dropped\n  - [ ] 200 lb", want: [["Squat", false, ["285 lb"]]] },
  { name: "a ticked target and an open one with the same words", lines: "- [x] Squat · done 2026-10-01\n- [ ] Squat\n  - [ ] 285 lb", want: [["Squat", true, []], ["Squat", false, ["285 lb"]]] },
];

for (const c of handWritten) {
  test(`targets read well with ${c.name}`, () => {
    assert.deepEqual(targetsOn(c.lines), c.want);
  });
}

const leads = [
  { name: "the first open row of the first open target", lines: `- [x] Run 5 km · done 2026-10-01\n${ROWS}`, want: "Squat: 285 lb × 8" },
  { name: "the target when it has no rows", lines: "- [ ] Wear the green shirt", want: "Wear the green shirt" },
  { name: "the target when each of its rows is ticked", lines: "- [ ] Squat\n  - [x] 275 lb × 8 · done 2026-10-18", want: "Squat" },
  { name: "nothing when each target is ticked", lines: "- [x] Run 5 km · done 2026-10-01", want: undefined },
];

for (const c of leads) {
  test(`the lead of a goal in the list is ${c.name}`, () => {
    assert.equal(goalLists(loadAll(brain(c.lines))).goals[0]!.lead, c.want);
  });
}

test("a to-do list shows the to-do of a goal and never a row", () => withApi(async (a) => {
  writeFileSync(join(a.root, LIFT), goalText(ROWS));
  const { data } = await a.call("GET", "/api/todos?view=all");
  const own = data.items.filter((t: { ref: string }) => t.ref.startsWith(LIFT)).map((t: { text: string }) => t.text);
  assert.deepEqual(own, ["Buy a lifting belt"]);
}));

test("Find keeps a row as goal text, and never as a to-do of its own", () => {
  const entries = chunkNote(LIFT, goalText(ROWS));
  const todos = entries.filter((e) => e.kind === "todo").map((e) => e.embedText);
  const targets = entries.find((e) => e.kind === "section" && e.text.startsWith("# Targets"));
  assert.deepEqual([todos, targets?.embedText], [["Squat", "Wear the green shirt", "Buy a lifting belt"], "Targets\n275 lb × 8\n285 lb × 8"]);
});

test("the home helper does not read an open row as an open to-do", () => {
  assert.deepEqual(openTodoTexts(loadAll(brain(ROWS))).filter((t) => t.includes("285")), []);
});

test("brain check finds nothing wrong with a goal that has rows", () => {
  const root = brain(ROWS);
  assert.deepEqual(allIssues(root, loadAll(root)).filter(([path]) => path === LIFT), []);
});

function historyOf(sections: string) {
  const root = makeBrain();
  writeFileSync(join(root, LIFT), `---\ntype: Goal\ntitle: Lift more\ndescription: Get strong.\nstatus: active\nareas: [fitness]\n---\n\n${sections}\n`);
  return goalView(loadAll(root), LIFT)!.history.map((h) => [h.date, h.text, h.kind]);
}

test("the history holds ticked targets, ticked rows and dated wins, the newest first", () => {
  const history = historyOf(
    "# Targets\n\n- [ ] Squat\n  - [x] 275 lb × 8 · done 2026-10-18\n  - [ ] 285 lb × 8\n- [x] Run 5 km · done 2026-03-05\n\n# Wins\n\n- 2025-09-06 · First gym session with Theo\n- 2026-10-20 · Slept 8 hours · all week\n",
  );
  assert.deepEqual(history, [
    ["2026-10-20", "Slept 8 hours · all week", "win"],
    ["2026-10-18", "Squat: 275 lb × 8", "row"],
    ["2026-03-05", "Run 5 km", "target"],
    ["2025-09-06", "First gym session with Theo", "win"],
  ]);
});

test("a row ticked by hand with no date stays in the history, after the dated ones", () => {
  const history = historyOf("# Targets\n\n- [ ] Squat\n  - [x] 225 lb × 8\n  - [x] 275 lb × 8 · done 2026-10-18");
  assert.deepEqual(history, [["2026-10-18", "Squat: 275 lb × 8", "row"], ["", "Squat: 225 lb × 8", "row"]]);
});

test("the history leaves out ticked to-dos, wins with no date and deleted targets", () => {
  const history = historyOf("# Targets\n\n- [x] Bench · done 2026-10-01 · dropped\n\n# To-dos\n\n- [x] Buy a belt · done 2026-10-02\n\n# Wins\n\n- Felt strong");
  assert.deepEqual(history, []);
});
