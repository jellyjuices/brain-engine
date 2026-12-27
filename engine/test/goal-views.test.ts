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

test("the goal and decision routes return the views, by slug or by path, and 404 for an unknown goal", async (t) => {
  const { a, notes } = await goalApi(t);
  const get = async (path: string) => (await a.call("GET", path)).data;
  const { hash, statuses, ...view } = await get("/api/goals/run-far");
  assert.deepEqual([view, hash.length, statuses], [JSON.parse(JSON.stringify(goalView(notes, RUN))), 64, ["active", "paused", "done", "archived"]]);
  assert.deepEqual((await get(`/api/goals/${RUN}`)).hash, hash);
  assert.deepEqual(await get("/api/goals"), goalLists(notes));
  assert.deepEqual(await get("/api/decisions/shoes"), JSON.parse(JSON.stringify(decisionView(notes, "decisions/shoes.md"))));
  assert.equal((await a.call("GET", "/api/goals/nope")).status, 404);
});

test("a decide-by to-do shows on Today, and the today and all views say which rows are decisions", async (t) => {
  const root = makeBrain();
  decision(root, "shoes", "open", now);
  todos(root, [`- [ ] Buy shoes · due ${now}`]);
  const a = await apiFor(t, root);
  const rows = async (view: string) => (await a.call("GET", `/api/todos?view=${view}`)).data.items.map((i: { text: string; kind?: string }) => [i.text, i.kind]);
  const want = [["Buy shoes", undefined], ["Decide: Pick shoes?", "decision"]];
  assert.deepEqual([await rows("today"), await rows("all")], [want, want]);
  assert.ok((await a.call("GET", "/api/today")).data.items.some((i: { text: string }) => i.text === "Decide: Pick shoes?"));
});

const RUN_LINK = "[Run far](../goals/run-far.md)";

function areaGoal(root: string, slug: string, body: string) {
  put(root, `goals/${slug}.md`, `type: Goal\ntitle: Goal ${slug}\ndescription: Run a long way.\nstatus: active\nareas: [health, fitness]`, body);
}

function linkedBrain(): string {
  const root = makeBrain();
  areaGoal(root, "run-far", `# Why\n\nI want to finish a marathon.\n\n# Targets\n\n- [x] Run 5 km · done 2026-10-01\n- [ ] Run 10 km\n- [ ] Run 20 km\n- [ ] Run 20 km\n\n# People\n\n- [Alex Sample](../people/alex-sample.md) · coach\n\n# Projects\n\n- [Race day](../projects/race-day.md)\n\n# Notes\n\n- 2026-11-02 · Felt good on the hills.\n`);
  areaGoal(root, "warm-up", "# Targets\n\n- [ ] Stretch\n\n# Related\n\n- [Run far](run-far.md)\n");
  put(root, "people/alex-sample.md", "type: Person\ntitle: Alex Sample\ndescription: A sample coach.", "# Notes\n");
  put(root, "projects/race-day.md", "type: Project\ntitle: Race day\ndescription: A sample race.", "# To-dos\n");
  put(root, "projects/plan.md", "type: Project\ntitle: Plan\ndescription: A sample plan.", `# To-dos\n\n- [ ] Stretch daily · toward ${RUN_LINK}\n`);
  put(root, "groups/run-club.md", "type: Group\ntitle: Run club\ndescription: A sample club.", `# Goals\n\n- ${RUN_LINK}\n`);
  put(root, "topics/running.md", "type: Topic\ntitle: Running\ndescription: A sample topic.", `# Goals\n\n- ${RUN_LINK} · main aim\n`);
  put(root, "journal/2026-11-02.md", "type: Journal\ntitle: Long run\ndescription: A sample entry.", `Ran for an hour toward ${RUN_LINK}.\n`);
  put(root, "decisions/shoes.md", "type: Decision\ntitle: Pick shoes?\ndescription: A sample choice.\nstatus: open\nareas: [health]", `# Goals\n\n- ${RUN_LINK}\n`);
  put(root, ".archive/old-plan.md", "type: Project\ntitle: Old plan\ndescription: A sample old plan.", `# Goals\n\n- [Run far](../goals/run-far.md)\n`);
  return root;
}

const pick = (links: { path: string; role?: string }[]) => links.map((l) => [l.path, l.role ?? ""]);

test("a goal view sorts the notes it links and the notes that link it by kind, with roles", () => {
  const v = goalView(loadAll(linkedBrain()), RUN)!;
  assert.deepEqual(
    { projects: pick(v.projects), people: pick(v.people), groups: pick(v.groups), topics: pick(v.topics), related: pick(v.related) },
    {
      projects: [["projects/plan.md", ""], ["projects/race-day.md", ""]],
      people: [["people/alex-sample.md", "coach"]],
      groups: [["groups/run-club.md", ""]],
      topics: [["topics/running.md", "main aim"]],
      related: [["journal/2026-11-02.md", ""]],
    },
  );
});

test("a person on a goal keeps all the words after their name", () => {
  const root = linkedBrain();
  areaGoal(root, "run-far", "# People\n\n- [Alex Sample](../people/alex-sample.md) · Runs 10 km · twice a week\n");
  assert.deepEqual(pick(goalView(loadAll(root), RUN)!.people), [["people/alex-sample.md", "Runs 10 km · twice a week"]]);
});

test("a goal view leaves out archived notes, and its tied goals and decisions from the linked lists", () => {
  const v = goalView(loadAll(linkedBrain()), RUN)!;
  const linked = [...v.projects, ...v.people, ...v.groups, ...v.topics, ...v.related].map((l) => l.path);
  assert.deepEqual(linked.filter((p) => [".archive/old-plan.md", "goals/warm-up.md", "decisions/shoes.md"].includes(p)), []);
});

test("a goal view carries its # Notes text, and its # Why text when the why field is empty", () => {
  const v = goalView(loadAll(linkedBrain()), RUN)!;
  assert.deepEqual([v.notes, v.why, v.description], ["- 2026-11-02 · Felt good on the hills.", "I want to finish a marathon.", "Run a long way."]);
});

test("the goals list gives each goal its description, areas, next to-do and decisions", () => {
  const [run] = goalLists(loadAll(linkedBrain())).goals;
  assert.deepEqual(
    [run.path, run.description, run.areas, run.next?.text, run.decisions.map((d) => d.path)],
    [RUN, "Run a long way.", ["health", "fitness"], "Stretch daily", ["decisions/shoes.md"]],
  );
});
