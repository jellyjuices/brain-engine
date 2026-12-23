import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadAll } from "../src/core/files.ts";
import { goalLists } from "../src/reports/goals.ts";
import { startApi } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";

const RUN = "goals/run-far.md";
const SLEEP = "goals/sleep-well.md";
const READ = "goals/read-more.md";
const SPRINT = "goals/sprint-fast.md";
const PLAN = "projects/plan.md";

function goal(path: string, title: string) {
  return [path, `---\ntype: Goal\ntitle: ${title}\ndescription: A sample goal.\nstatus: active\n---\n\n# Targets\n`] as const;
}

function brain(): string {
  const root = makeBrain();
  for (const [path, text] of [
    goal(RUN, "Run far"),
    goal(SLEEP, "Sleep well"),
    goal(READ, "Read more"),
    goal(SPRINT, "Sprint fast"),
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

function put(root: string, path: string, front: string, body = "") {
  writeFileSync(join(root, path), `---\n${front}\n---\n\n${body}`);
}

test("GET /api/goals lists goals by title when nothing else sets them apart", async (t) => {
  const { titles } = await api(t);
  assert.deepEqual(await titles(), ["Read more", "Run far", "Sleep well", "Sprint fast"]);
});

test("the order of the owner wins, then the closest date, then the latest tick, then the title", () => {
  const root = makeBrain();
  const active = (slug: string, extra = "", body = "") => put(root, `goals/${slug}.md`, `type: Goal\ntitle: ${slug}\nstatus: active${extra}`, body);
  active("a-plain");
  active("b-words", "\nwhen: in the summer");
  active("c-target", "", "# Targets\n\n- [x] Squat · done 2026-10-03\n");
  active("d-row", "", "# Targets\n\n- [ ] Squat\n  - [x] 275 lb · done 2026-10-05\n");
  active("e-todo", "", "# To-dos\n\n- [x] Buy a belt · done 2026-10-04\n");
  active("f-far", "\nwhen: 2028-01-01");
  active("g-close", "\nwhen: 2027-01-01");
  active("h-second", "\norder: 2");
  active("i-first", "\norder: 1\nwhen: 2029-01-01");
  assert.deepEqual(goalLists(loadAll(root)).goals.map((g) => g.title), ["i-first", "h-second", "g-close", "f-far", "d-row", "e-todo", "c-target", "a-plain", "b-words"]);
});

test("a goal in the list says its own order and its latest tick, so the app can place it", () => {
  const root = makeBrain();
  put(root, "goals/squat.md", "type: Goal\ntitle: Squat\nstatus: active\norder: 3", "# Targets\n\n- [x] Squat 60 kg · done 2026-10-03\n- [ ] Squat 80 kg\n");
  put(root, "goals/read.md", "type: Goal\ntitle: Read\nstatus: active");
  const places = goalLists(loadAll(root)).goals.map(({ title, order, lastTick }) => [title, order, lastTick]);
  assert.deepEqual(places, [["Squat", 3, "2026-10-03"], ["Read", undefined, undefined]]);
});

test("stopped has the paused goals by the date they come back, then the others by the date they stopped, and no deleted goal", () => {
  const root = makeBrain();
  const stopped = (path: string, front: string) => put(root, path, `type: Goal\ntitle: ${path}\n${front}`);
  stopped("goals/a.md", "status: archived");
  stopped("goals/b.md", "status: done\nstopped: 2026-10-01");
  stopped("goals/c.md", "status: archived\nstopped: 2026-10-02");
  stopped("goals/d.md", "status: paused");
  stopped("goals/e.md", "status: paused\nback: 2099-05-01");
  stopped("goals/f.md", "status: paused\nback: 2099-04-01");
  stopped("goals/g.md", "status: paused\nback: 2026-11-01");
  stopped(".archive/h.md", "status: active\nstopped: 2026-10-03");
  const { goals, stopped: list } = goalLists(loadAll(root));
  assert.deepEqual([goals.map((g) => g.path), list.map((g) => g.path)], [["goals/g.md"], ["goals/f.md", "goals/e.md", "goals/d.md", "goals/c.md", "goals/b.md", "goals/a.md"]]);
});

test("next is an open to-do with its ref, never a target and never the to-do of another goal", async (t) => {
  const { a } = await api(t);
  put(a.root, RUN, "type: Goal\ntitle: Run far\nstatus: active", "# Targets\n\n- [ ] Run 5 km\n");
  put(a.root, SPRINT, "type: Goal\ntitle: Sprint fast\nstatus: active", "# To-dos\n\n- [x] Buy shoes · done 2026-10-01\n- [ ] Find a track\n");
  put(a.root, SLEEP, "type: Goal\ntitle: Sleep well\nstatus: active", "# Projects\n\n- [Plan](../projects/plan.md)\n");
  put(a.root, PLAN, "type: Project\ntitle: Plan\ndescription: A sample plan.", "# To-dos\n\n- [ ] Buy curtains\n");
  const { goals } = (await a.call("GET", "/api/goals")).data;
  const next = Object.fromEntries(goals.map((g: { path: string; next?: { text: string; path: string; ref: string } }) => [g.path, g.next && [g.next.text, g.next.path, typeof g.next.ref]]));
  assert.deepEqual(next, { [READ]: undefined, [RUN]: undefined, [SPRINT]: ["Find a track", SPRINT, "string"], [SLEEP]: ["Buy curtains", PLAN, "string"] });
});

test("POST /api/goal-order sets the order the goals list uses and gives an undo id", async (t) => {
  const { a, titles } = await api(t);
  const res = await a.call("POST", "/api/goal-order", { paths: [SLEEP, SPRINT, RUN, READ] });
  assert.deepEqual([res.status, await titles()], [200, ["Sleep well", "Sprint fast", "Run far", "Read more"]]);
  assert.match(res.data.undo_id, /^[0-9a-f]{8}$/);
});

test("goals the order does not name keep their place after the named ones", async (t) => {
  const { a, titles } = await api(t);
  await a.call("POST", "/api/goal-order", { paths: [SLEEP, RUN, READ] });
  await a.call("POST", "/api/goal-order", { paths: [READ] });
  assert.deepEqual(await titles(), ["Read more", "Sleep well", "Run far", "Sprint fast"]);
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
