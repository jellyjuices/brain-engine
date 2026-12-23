import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadAll } from "../src/core/files.ts";
import { today } from "../src/core/notes.ts";
import { goalView } from "../src/reports/goals.ts";
import { startApi } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";

const RUN = "goals/run-far.md";
const LINK = "[Run far](../goals/run-far.md)";

function put(root: string, rel: string, front: string, body: string) {
  writeFileSync(join(root, rel), `---\n${front}\n---\n\n${body}`);
}

function goal(root: string, slug: string, body: string, extra = "") {
  put(root, `goals/${slug}.md`, `type: Goal\ntitle: Goal ${slug}\ndescription: Run a long way.\nstatus: active\nareas: [health, fitness]${extra}`, body);
}

function linkedBrain(): string {
  const root = makeBrain();
  goal(root, "run-far", `# Why\n\nI want to finish a marathon.\n\n# Targets\n\n- [x] Run 5 km · done 2026-10-01\n- [ ] Run 10 km\n- [ ] Run 20 km\n- [ ] Run 20 km\n\n# People\n\n- [Alex Sample](../people/alex-sample.md) · coach\n\n# Projects\n\n- [Race day](../projects/race-day.md)\n\n# Notes\n\n- 2026-11-02 · Felt good on the hills.\n`);
  goal(root, "warm-up", "# Targets\n\n- [ ] Stretch\n\n# Related\n\n- [Run far](run-far.md)\n", "\nparent: run-far");
  put(root, "people/alex-sample.md", "type: Person\ntitle: Alex Sample\ndescription: A sample coach.", "# Notes\n");
  put(root, "projects/race-day.md", "type: Project\ntitle: Race day\ndescription: A sample race.", "# To-dos\n");
  put(root, "projects/plan.md", "type: Project\ntitle: Plan\ndescription: A sample plan.", `# To-dos\n\n- [ ] Stretch daily · toward ${LINK}\n`);
  put(root, "groups/run-club.md", "type: Group\ntitle: Run club\ndescription: A sample club.", `# Goals\n\n- ${LINK}\n`);
  put(root, "topics/running.md", "type: Topic\ntitle: Running\ndescription: A sample topic.", `# Goals\n\n- ${LINK} · main aim\n`);
  put(root, "journal/2026-11-02.md", "type: Journal\ntitle: Long run\ndescription: A sample entry.", `Ran for an hour toward ${LINK}.\n`);
  put(root, "decisions/shoes.md", "type: Decision\ntitle: Pick shoes?\ndescription: A sample choice.\nstatus: open\nareas: [health]", `# Goals\n\n- ${LINK}\n`);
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
  goal(root, "run-far", "# People\n\n- [Alex Sample](../people/alex-sample.md) · Runs 10 km · twice a week\n");
  assert.deepEqual(pick(goalView(loadAll(root), RUN)!.people), [["people/alex-sample.md", "Runs 10 km · twice a week"]]);
});

test("a goal view leaves out archived notes, and its subgoals and decisions from the linked lists", () => {
  const v = goalView(loadAll(linkedBrain()), RUN)!;
  const linked = [...v.projects, ...v.people, ...v.groups, ...v.topics, ...v.related].map((l) => l.path);
  assert.deepEqual(linked.filter((p) => [".archive/old-plan.md", "goals/warm-up.md", "decisions/shoes.md"].includes(p)), []);
});

test("a goal view carries its # Notes text, and its # Why text when the why field is empty", () => {
  const v = goalView(loadAll(linkedBrain()), RUN)!;
  assert.deepEqual([v.notes, v.why, v.description], ["- 2026-11-02 · Felt good on the hills.", "I want to finish a marathon.", "Run a long way."]);
});

async function api(t: TestContext) {
  const a = await startApi({}, linkedBrain());
  t.after(() => a.close());
  return a;
}

test("GET /api/goals gives each top goal its areas, next step, subgoals and decisions", async (t) => {
  const a = await api(t);
  const [run] = (await a.call("GET", "/api/goals")).data.goals;
  assert.deepEqual(
    [run.path, run.areas, run.next?.text, run.subgoals.map((s: { path: string; areas: string[] }) => [s.path, s.areas]), run.decisions.map((d: { path: string }) => d.path)],
    [RUN, ["health", "fitness"], "Stretch daily", [["goals/warm-up.md", ["health", "fitness"]]], ["decisions/shoes.md"]],
  );
});

test("POST /api/cross-off crosses off the open target with today's date and gives an undo id", async (t) => {
  const a = await api(t);
  const crossed = await a.call("POST", "/api/cross-off", { path: RUN, text: "Run 10 km" });
  assert.equal(crossed.status, 200);
  assert.match(crossed.data.undo_id, /^[0-9a-f]{8}$/);
  assert.match(readFileSync(join(a.root, RUN), "utf8"), new RegExp(`- \\[x\\] Run 10 km · done ${today()}`));
});

test("undo with the cross-off's id puts the target back open", async (t) => {
  const a = await api(t);
  const before = readFileSync(join(a.root, RUN), "utf8");
  const crossed = await a.call("POST", "/api/cross-off", { path: RUN, text: "Run 10 km" });
  await a.call("POST", "/api/undo", { id: crossed.data.undo_id });
  assert.equal(readFileSync(join(a.root, RUN), "utf8"), before);
});

const refused = [
  { name: "a target that is not there", body: { path: RUN, text: "Run 50 km" } },
  { name: "a target already crossed off", body: { path: RUN, text: "Run 5 km" } },
  { name: "words that match two open targets", body: { path: RUN, text: "Run 20 km" } },
  { name: "a note that is not a goal", body: { path: "projects/plan.md", text: "Stretch daily" } },
];

for (const c of refused) {
  test(`POST /api/cross-off on ${c.name} is 400 and changes nothing`, async (t) => {
    const a = await api(t);
    const before = readFileSync(join(a.root, c.body.path), "utf8");
    const res = await a.call("POST", "/api/cross-off", c.body);
    assert.deepEqual([res.status, readFileSync(join(a.root, c.body.path), "utf8")], [400, before]);
  });
}
