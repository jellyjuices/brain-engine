import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { today } from "../src/core/notes.ts";
import { startApi } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";

const RUN = "goals/run-far.md";
const PLAN = "projects/plan.md";
const GOAL_BODY = "# Why\n\n# Targets\n\n- [x] Run 5 km · done 2026-10-01\n- [ ] Run 10 km\n- [ ] Run 20 km\n- [ ] Run 20 km\n\n# Notes\n";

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

test("POST /api/edit-todo with toward points the to-do at the goal, and undo with its id puts it back", async (t) => {
  const { a, read } = await api(t);
  const before = read(PLAN);
  const res = await a.call("POST", "/api/edit-todo", { ref: `${PLAN}::Stretch daily`, toward: RUN });
  assert.equal(res.status, 200);
  assert.match(read(PLAN), /- \[ \] Stretch daily · toward \[Run far\]\(\.\.\/goals\/run-far\.md\) · due 2026-12-01/);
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

test('POST /api/edit-todo writes priority "high" on the line, and "normal" clears it', async (t) => {
  const { a, read } = await api(t);
  const priority = (value: string) => a.call("POST", "/api/edit-todo", { ref: `${PLAN}::Stretch daily`, priority: value });
  assert.equal((await priority("high")).status, 200);
  assert.match(read(PLAN), /- \[ \] Stretch daily · due 2026-12-01 · priority high/);
  assert.equal((await priority("normal")).status, 200);
  assert.doesNotMatch(read(PLAN), /high|low/);
});

test("POST /api/cross-off ticks the open target with today's date, and undo with its id opens it", async (t) => {
  const { a, read } = await api(t);
  const before = read(RUN);
  const crossed = await a.call("POST", "/api/cross-off", { path: RUN, text: "Run 10 km" });
  assert.equal(crossed.status, 200);
  assert.match(read(RUN), new RegExp(`- \\[x\\] Run 10 km · done ${today()}`));
  await a.call("POST", "/api/undo", { id: crossed.data.undo_id });
  assert.equal(read(RUN), before);
});

const refused = [
  { path: "/api/targets", body: { path: PLAN, text: "Run 15 km" }, status: 400 },
  { path: "/api/targets", body: { path: RUN, text: "  " }, status: 400 },
  { path: "/api/targets", body: { path: RUN, texts: ["Run 15 km"] }, status: 400 },
  { path: "/api/targets", body: { path: "goals/swim-far.md", text: "Swim 1 km" }, status: 404 },
  { path: "/api/edit-todo", body: { ref: `${PLAN}::Buy shoes`, toward: RUN }, status: 400 },
  { path: "/api/edit-todo", body: { ref: `${PLAN}::Stretch daily`, toward: PLAN }, status: 400 },
  { path: "/api/edit-todo", body: { ref: `${PLAN}::Stretch daily`, toward: "goals/swim-far.md" }, status: 404 },
  { path: "/api/edit-todo", body: { ref: `${PLAN}::Stretch daily`, priority: "top" }, status: 400 },
  { path: "/api/cross-off", body: { path: RUN, text: "Run 50 km" }, status: 400 },
  { path: "/api/cross-off", body: { path: RUN, text: "Run 5 km" }, status: 400 },
  { path: "/api/cross-off", body: { path: RUN, text: "Run 20 km" }, status: 400 },
  { path: "/api/cross-off", body: { path: PLAN, text: "Stretch daily" }, status: 400 },
];

test("a bad target, to-do edit or cross-off is refused and changes nothing", async (t) => {
  const { a, read } = await api(t);
  const before = [read(RUN), read(PLAN)];
  const replies = await Promise.all(refused.map((c) => a.call("POST", c.path, c.body)));
  assert.deepEqual(replies.map((r) => r.status), refused.map((c) => c.status));
  assert.deepEqual([read(RUN), read(PLAN)], before);
});
