import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startApi } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";

const RUN = "goals/run-far.md";
const SLEEP = "goals/sleep-well.md";
const READ = "goals/read-more.md";
const SPRINT = "goals/sprint-fast.md";
const PLAN = "projects/plan.md";

function goal(path: string, title: string, extra = "") {
  return [path, `---\ntype: Goal\ntitle: ${title}\ndescription: A sample goal.\nstatus: active\n${extra}---\n\n# Targets\n`] as const;
}

function brain(): string {
  const root = makeBrain();
  for (const [path, text] of [
    goal(RUN, "Run far"),
    goal(SLEEP, "Sleep well"),
    goal(READ, "Read more"),
    goal(SPRINT, "Sprint fast", "parent: run-far\n"),
  ])
    writeFileSync(join(root, path), text);
  writeFileSync(join(root, PLAN), "---\ntype: Project\ntitle: Plan\ndescription: A sample plan.\n---\n");
  return root;
}

async function api(t: TestContext) {
  const a = await startApi({}, brain());
  t.after(() => a.close());
  const read = (path: string) => readFileSync(join(a.root, path), "utf8");
  const titles = async () => ((await a.call("GET", "/api/goals")).data.goals as { title: string }[]).map((g) => g.title);
  return { a, read, titles };
}

test("GET /api/goals lists goals by title when none has an order", async (t) => {
  const { titles } = await api(t);
  assert.deepEqual(await titles(), ["Read more", "Run far", "Sleep well"]);
});

test("POST /api/goal-order sets the order the goals list uses and gives an undo id", async (t) => {
  const { a, titles } = await api(t);
  const res = await a.call("POST", "/api/goal-order", { paths: [SLEEP, RUN, READ] });
  assert.deepEqual([res.status, await titles()], [200, ["Sleep well", "Run far", "Read more"]]);
  assert.match(res.data.undo_id, /^[0-9a-f]{8}$/);
});

test("undo with the order's id puts every goal file back", async (t) => {
  const { a, read } = await api(t);
  const before = [read(RUN), read(SLEEP), read(READ)];
  const res = await a.call("POST", "/api/goal-order", { paths: [SLEEP, RUN, READ] });
  await a.call("POST", "/api/undo", { id: res.data.undo_id });
  assert.deepEqual([read(RUN), read(SLEEP), read(READ)], before);
});

const badOrders = [
  { name: "a note that is not a goal", paths: [RUN, PLAN], status: 400 },
  { name: "a goal and a subgoal of another parent", paths: [SLEEP, SPRINT], status: 400 },
  { name: "the same goal twice", paths: [RUN, RUN], status: 400 },
  { name: "an empty list", paths: [], status: 400 },
  { name: "a goal that is not there", paths: ["goals/swim-far.md"], status: 404 },
];

for (const c of badOrders) {
  test(`POST /api/goal-order with ${c.name} is ${c.status} and changes nothing`, async (t) => {
    const { a, read } = await api(t);
    const before = [read(RUN), read(SLEEP), read(SPRINT)];
    const res = await a.call("POST", "/api/goal-order", { paths: c.paths });
    assert.deepEqual([res.status, read(RUN), read(SLEEP), read(SPRINT)], [c.status, ...before]);
  });
}
