import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadAll } from "../src/core/files.ts";
import { addDays, today } from "../src/core/notes.ts";
import { decisionView } from "../src/reports/decisions.ts";
import { goalLists, goalView } from "../src/reports/goals.ts";
import { dayList } from "../src/todos/day-list.ts";
import { apiFor } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";

const now = today();
const tomorrow = addDays(now, 1);
const RUN = "goals/run-far.md";
const WARM = "goals/warm-up.md";

function put(root: string, rel: string, front: string, body: string) {
  writeFileSync(join(root, rel), `---\n${front}\n---\n\n${body}`);
}

function goal(root: string, slug: string, targets: string, extra = "") {
  put(root, `goals/${slug}.md`, `type: Goal\ntitle: Goal ${slug}\ndescription: A sample goal.\nwhy: Because.\nstatus: active\nareas: [health]${extra}`, `# Why\n\n# Targets\n\n${targets}\n\n# Wins\n\n# Notes\n`);
}

function decision(root: string, slug: string, status: string, by: string, goalLink = `- [Goal run-far](../goals/run-far.md)`) {
  put(root, `decisions/${slug}.md`, `type: Decision\ntitle: Pick ${slug}?\ndescription: A sample choice.\nstatus: ${status}\ndecide_by: ${by}\nsubjects: []\nareas: [health]`, `# Rants\n\n# Buckets\n\n# Options\n\n# Decided\n\nWe chose the second.\n\n# Goals\n\n${goalLink}\n`);
}

function todos(root: string, lines: string[]) {
  put(root, "projects/plan.md", "type: Project\ntitle: Plan\ndescription: A sample project.", `# To-dos\n\n${lines.join("\n")}\n\n# Notes\n`);
}

const TOWARD_RUN = "toward [Run](../goals/run-far.md)";

test("a goal view holds its targets and the to-dos toward it, ticked ones too", () => {
  const root = makeBrain();
  goal(root, "run-far", "- [ ] Run 5 km\n- [x] Run 3 km · done 2026-03-01");
  todos(root, [`- [x] Buy shoes · ${TOWARD_RUN} · done 2026-04-02`, `- [ ] Stretch daily · ${TOWARD_RUN}`, "- [ ] Unrelated"]);
  const v = goalView(loadAll(root), RUN)!;
  assert.deepEqual(
    { targets: v.targets.map((s) => [s.text, s.done]), toward: v.toward.map((s) => [s.text, s.done]) },
    { targets: [["Run 5 km", false], ["Run 3 km", true]], toward: [["Buy shoes", true], ["Stretch daily", false]] },
  );
});

test("a dropped to-do and a dropped target are left out", () => {
  const root = makeBrain();
  goal(root, "run-far", "- [x] Run 5 km · done 2026-03-05\n- [x] Run 10 km · dropped");
  todos(root, [`- [x] Old plan · ${TOWARD_RUN} · done 2026-04-02 · dropped`]);
  const v = goalView(loadAll(root), RUN)!;
  assert.deepEqual([v.targets.map((s) => s.text), v.toward], [["Run 5 km"], []]);
});

test("a goal with an old parent is a goal of its own, and shares no target or to-do with that goal", () => {
  const root = makeBrain();
  goal(root, "run-far", "- [ ] Run 10 km");
  goal(root, "warm-up", "- [ ] Sprint", "\nparent: run-far");
  todos(root, ["- [ ] Foam roll · toward [Warm](../goals/warm-up.md)"]);
  const notes = loadAll(root);
  const lines = (path: string) => [...goalView(notes, path)!.targets, ...goalView(notes, path)!.toward].map((s) => s.text);
  assert.deepEqual([lines(RUN), lines(WARM), goalView(notes, RUN)!.ties], [["Run 10 km"], ["Sprint", "Foam roll"], []]);
});

test("a goal with no open to-do has no next, and leads with its open target", () => {
  const root = makeBrain();
  goal(root, "run-far", `- [x] Run 5 km · done ${addDays(now, -3)}\n- [ ] Run 10 km`);
  todos(root, [`- [x] Buy shoes · ${TOWARD_RUN} · done ${addDays(now, -1)}`]);
  const v = goalView(loadAll(root), RUN)!;
  assert.deepEqual([v.next, v.lead], [undefined, "Run 10 km"]);
});

test("a decide_by decision is a to-do on its date, until it is decided", () => {
  const root = makeBrain();
  goal(root, "run-far", "");
  decision(root, "shoes", "open", now);
  decision(root, "later", "open", tomorrow);
  const texts = () => dayList(root).map((i) => [i.kind, i.text, i.group]);
  assert.deepEqual(texts(), [["decision", "Decide: Pick shoes?", "today"]]);
  decision(root, "shoes", "decided", now);
  assert.deepEqual(texts(), []);
});

test("a decision linked through # Goals shows under the goal", () => {
  const root = makeBrain();
  goal(root, "run-far", "");
  decision(root, "shoes", "open", tomorrow);
  decision(root, "loose", "open", tomorrow, "- [Other](../goals/other.md)");
  const notes = loadAll(root);
  assert.deepEqual(goalView(notes, RUN)!.decisions, [{ path: "decisions/shoes.md", title: "Pick shoes?", status: "open", decide_by: tomorrow }]);
  const d = decisionView(notes, "decisions/shoes.md")!;
  assert.equal(d.goals[0].path, RUN);
  assert.equal(d.todo?.due, tomorrow);
  assert.equal(d.decided, "We chose the second.");
});

async function goalApi(t: TestContext) {
  const root = makeBrain();
  goal(root, "run-far", "- [x] Run 5 km · done 2026-03-05\n- [ ] Run 10 km");
  decision(root, "shoes", "open", now);
  const a = await apiFor(t, root);
  return { a, notes: loadAll(root) };
}

test("GET /api/goals/:slug returns the goal view", async (t) => {
  const { a, notes } = await goalApi(t);
  const g = await a.call("GET", "/api/goals/run-far");
  const { hash, statuses, ...view } = g.data;
  assert.deepEqual(
    [view, hash.length, statuses],
    [JSON.parse(JSON.stringify(goalView(notes, RUN))), 64, ["active", "paused", "done", "archived"]],
  );
});

test("GET /api/goals/:path returns the same view as the slug", async (t) => {
  const { a } = await goalApi(t);
  const byPath = await a.call("GET", `/api/goals/${RUN}`);
  assert.deepEqual(byPath.data, (await a.call("GET", "/api/goals/run-far")).data);
});

test("GET /api/goals gives the active goals and the stopped ones", async (t) => {
  const { a, notes } = await goalApi(t);
  assert.deepEqual((await a.call("GET", "/api/goals")).data, goalLists(notes));
});

const GONE = ["percent", "done", "total", "recent", "wins", "subgoals", "parent"];

for (const path of ["/api/goals", "/api/goals/run-far"]) {
  test(`GET ${path} gives a goal no percent, count, wins or subgoals`, async (t) => {
    const { a } = await goalApi(t);
    const { data } = await a.call("GET", path);
    const goal = data.goals?.[0] ?? data;
    assert.deepEqual([goal.path, GONE.filter((field) => field in goal)], [RUN, []]);
  });
}

test("GET /api/decisions/:slug returns the decision view", async (t) => {
  const { a, notes } = await goalApi(t);
  const d = await a.call("GET", "/api/decisions/shoes");
  assert.deepEqual(d.data, JSON.parse(JSON.stringify(decisionView(notes, "decisions/shoes.md"))));
});

test("an unknown goal is 404", async (t) => {
  const { a } = await goalApi(t);
  assert.equal((await a.call("GET", "/api/goals/nope")).status, 404);
});

test("the decide-by to-do shows in the today view and on Today", async (t) => {
  const { a } = await goalApi(t);
  const view = await a.call("GET", "/api/todos?view=today");
  assert.deepEqual(view.data.items.map((i: { text: string }) => i.text), ["Decide: Pick shoes?"]);
  assert.equal((await a.call("GET", "/api/today")).data.items[0].text, "Decide: Pick shoes?");
});

for (const { view, by } of [{ view: "today", by: now }, { view: "soon", by: tomorrow }, { view: "all", by: tomorrow }])
  test(`the ${view} view says which rows are decisions`, async (t) => {
    const root = makeBrain();
    decision(root, "shoes", "open", by);
    todos(root, [`- [ ] Buy shoes · due ${by}`]);
    const { data } = await (await apiFor(t, root)).call("GET", `/api/todos?view=${view}`);
    assert.deepEqual(data.items.map((i: { text: string; kind?: string }) => [i.text, i.kind]), [["Buy shoes", undefined], ["Decide: Pick shoes?", "decision"]]);
  });
