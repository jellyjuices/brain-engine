import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startApi } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";

const RUN = "goals/run-far.md";
const PLAN = "projects/plan.md";
const GOAL_BODY = "# Why\n\n# Targets\n\n- [ ] Run 10 km\n\n# Notes\n";

function brain(): string {
  const root = makeBrain();
  writeFileSync(join(root, RUN), `---\ntype: Goal\ntitle: Run far\ndescription: Run a long way.\nstatus: active\nareas: [health]\n---\n\n${GOAL_BODY}`);
  writeFileSync(join(root, PLAN), "---\ntype: Project\ntitle: Plan\ndescription: A sample plan.\n---\n\n# To-dos\n\n- [ ] Stretch daily · due 2026-12-01\n- [x] Buy shoes · done 2026-11-01\n");
  return root;
}

async function api(t: TestContext) {
  const a = await startApi({}, brain());
  t.after(() => a.close());
  const read = (path: string) => readFileSync(join(a.root, path), "utf8");
  return { a, read };
}

test("POST /api/targets adds each target at the end of # Targets and gives an undo id", async (t) => {
  const { a, read } = await api(t);
  const res = await a.call("POST", "/api/targets", { path: RUN, texts: ["Run 15 km", " Run 20 km "] });
  assert.deepEqual([res.status, res.data.targets], [200, ["Run 15 km", "Run 20 km"]]);
  assert.match(res.data.undo_id, /^[0-9a-f]{8}$/);
  assert.match(read(RUN), /- \[ \] Run 10 km\n- \[ \] Run 15 km\n- \[ \] Run 20 km\n/);
});

test("undo with the targets' id takes both targets back out", async (t) => {
  const { a, read } = await api(t);
  const before = read(RUN);
  const res = await a.call("POST", "/api/targets", { path: RUN, texts: ["Run 15 km", "Run 20 km"] });
  await a.call("POST", "/api/undo", { id: res.data.undo_id });
  assert.equal(read(RUN), before);
});

const badTargets = [
  { name: "a note that is not a goal", body: { path: PLAN, texts: ["Run 15 km"] }, status: 400 },
  { name: "no words", body: { path: RUN, texts: ["  "] }, status: 400 },
  { name: "an empty list", body: { path: RUN, texts: [] }, status: 400 },
  { name: "a goal that is not there", body: { path: "goals/swim-far.md", texts: ["Swim 1 km"] }, status: 404 },
];

for (const c of badTargets) {
  test(`POST /api/targets with ${c.name} is ${c.status} and changes nothing`, async (t) => {
    const { a, read } = await api(t);
    const before = [read(RUN), read(PLAN)];
    const res = await a.call("POST", "/api/targets", c.body);
    assert.deepEqual([res.status, read(RUN), read(PLAN)], [c.status, ...before]);
  });
}

test("POST /api/edit-todo with toward points the to-do at the goal and gives an undo id", async (t) => {
  const { a, read } = await api(t);
  const res = await a.call("POST", "/api/edit-todo", { ref: `${PLAN}::Stretch daily`, toward: RUN });
  assert.equal(res.status, 200);
  assert.match(res.data.undo_id, /^[0-9a-f]{8}$/);
  assert.match(read(PLAN), /- \[ \] Stretch daily · toward \[Run far\]\(\.\.\/goals\/run-far\.md\) · due 2026-12-01/);
});

test("undo with the toward edit's id puts the to-do back", async (t) => {
  const { a, read } = await api(t);
  const before = read(PLAN);
  const res = await a.call("POST", "/api/edit-todo", { ref: `${PLAN}::Stretch daily`, toward: RUN });
  await a.call("POST", "/api/undo", { id: res.data.undo_id });
  assert.equal(read(PLAN), before);
});

test("POST /api/edit-todo toward a goal the to-do already points at writes nothing", async (t) => {
  const { a, read } = await api(t);
  await a.call("POST", "/api/edit-todo", { ref: `${PLAN}::Stretch daily`, toward: RUN });
  const once = read(PLAN);
  const again = await a.call("POST", "/api/edit-todo", { ref: `${PLAN}::Stretch daily`, toward: RUN });
  assert.deepEqual([again.status, again.data.undo_id, read(PLAN)], [200, undefined, once]);
});

const badToward = [
  { name: "a done to-do", body: { ref: `${PLAN}::Buy shoes`, toward: RUN }, status: 400 },
  { name: "a note that is not a goal", body: { ref: `${PLAN}::Stretch daily`, toward: PLAN }, status: 400 },
  { name: "a goal that is not there", body: { ref: `${PLAN}::Stretch daily`, toward: "goals/swim-far.md" }, status: 404 },
];

for (const c of badToward) {
  test(`POST /api/edit-todo toward with ${c.name} is ${c.status} and changes nothing`, async (t) => {
    const { a, read } = await api(t);
    const before = read(PLAN);
    const res = await a.call("POST", "/api/edit-todo", c.body);
    assert.deepEqual([res.status, read(PLAN)], [c.status, before]);
  });
}

test('POST /api/edit-todo with priority: "high" writes the priority on the line', async (t) => {
  const { a, read } = await api(t);
  const res = await a.call("POST", "/api/edit-todo", {
    ref: `${PLAN}::Stretch daily`,
    priority: "high",
  });
  assert.equal(res.status, 200);
  assert.match(res.data.undo_id, /^[0-9a-f]{8}$/);
  assert.match(read(PLAN), /- \[ \] Stretch daily · due 2026-12-01 · priority high/);
});

test('POST /api/edit-todo with priority: "normal" clears it', async (t) => {
  const { a, read } = await api(t);
  await a.call("POST", "/api/edit-todo", { ref: `${PLAN}::Stretch daily`, priority: "high" });
  assert.match(read(PLAN), /high/);
  const res = await a.call("POST", "/api/edit-todo", {
    ref: `${PLAN}::Stretch daily`,
    priority: "normal",
  });
  assert.equal(res.status, 200);
  assert.doesNotMatch(read(PLAN), /high|low/);
});

test('POST /api/edit-todo with priority: "top" is 400', async (t) => {
  const { a, read } = await api(t);
  const before = read(PLAN);
  const res = await a.call("POST", "/api/edit-todo", {
    ref: `${PLAN}::Stretch daily`,
    priority: "top",
  });
  assert.equal(res.status, 400);
  assert.equal(read(PLAN), before);
});
