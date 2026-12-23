import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startApi } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";

const RUN = "goals/run-far.md";
const PLAN = "projects/plan.md";
const NOTES_WITH_SUB = "# Notes\n\nStart slow.\n\n## Routes\n\nRiver loop.\n";

function brain(): string {
  const root = makeBrain();
  writeFileSync(join(root, "areas/health.md"), "---\ntype: Area\ntitle: Health\ndescription: Body and mind.\n---\n\n# Notes\n");
  writeFileSync(join(root, "areas/work.md"), "---\ntype: Area\ntitle: Work\ndescription: Work life.\n---\n\n# Notes\n");
  writeFileSync(join(root, RUN), `---\ntype: Goal\ntitle: Run far\ndescription: Run a long way.\nstatus: active\nareas: [health]\n---\n\n# Why\n\nI want to feel strong.\n\n# Targets\n\n- [ ] Run 10 km\n\n${NOTES_WITH_SUB}`);
  writeFileSync(join(root, PLAN), "---\ntype: Project\ntitle: Plan\ndescription: A sample plan.\n---\n\n# To-dos\n");
  return root;
}

async function api(t: TestContext) {
  const a = await startApi({}, brain());
  t.after(() => a.close());
  const read = (path: string) => readFileSync(join(a.root, path), "utf8");
  const baseOf = async (path = RUN) => (await a.call("GET", `/api/goals/${path}`)).data.hash as string;
  const edit = async (body: object) => a.call("POST", "/api/goal-fields", { path: RUN, base: await baseOf(), ...body });
  return { a, read, edit, baseOf };
}

test("GET /api/goals/<path> carries the hash of the file", async (t) => {
  const { a, baseOf } = await api(t);
  const first = await baseOf();
  await a.call("POST", "/api/goal-fields", { path: RUN, base: first, status: "archived" });
  assert.deepEqual([first.length, (await baseOf()) === first], [64, false]);
});

test("POST /api/goal-fields changes the named fields only and gives an undo id", async (t) => {
  const { read, edit } = await api(t);
  const res = await edit({ title: " Run very far ", status: "archived", when: "next year", description: "Run a marathon." });
  assert.deepEqual([res.status, res.data.changed], [200, ["title", "description", "when", "status"]]);
  assert.match(res.data.undo_id, /^[0-9a-f]{8}$/);
  const text = read(RUN);
  assert.match(text, /title: Run very far\n/);
  assert.match(text, /status: archived\n/);
  assert.match(text, /when: next year\n/);
  assert.match(text, /# Targets\n\n- \[ \] Run 10 km\n/);
});

test("a title change keeps the file name", async (t) => {
  const { a, edit } = await api(t);
  await edit({ title: "Swim far" });
  const goal = await a.call("GET", `/api/goals/${RUN}`);
  assert.deepEqual([goal.data.title, existsSync(join(a.root, RUN)), existsSync(join(a.root, "goals/swim-far.md"))], ["Swim far", true, false]);
});

test("an empty value takes an optional field away", async (t) => {
  const { read, edit } = await api(t);
  await edit({ when: "soon" });
  await edit({ when: "", description: "" });
  assert.doesNotMatch(read(RUN), /when:|description:/);
});

test("why edits the # Why section when the note keeps it there", async (t) => {
  const { read, edit } = await api(t);
  await edit({ why: "Because I can." });
  const text = read(RUN);
  assert.match(text, /# Why\n\nBecause I can\.\n\n# Targets/);
  assert.doesNotMatch(text, /why:/);
});

test("notes replace the # Notes section, and add it when it is missing", async (t) => {
  const { a, read, edit } = await api(t);
  await edit({ notes: "Run with a friend.\n\n- Sundays" });
  assert.match(read(RUN), /# Notes\n\nRun with a friend\.\n\n- Sundays\n$/);
  const goal = await a.call("GET", `/api/goals/${RUN}`);
  assert.equal(goal.data.notes, "Run with a friend.\n\n- Sundays");
  await edit({ notes: "" });
  assert.match(read(RUN), /# Notes\n$/);
});

test("the notes the page loaded come back whole, with their ## block, and the sections around stay", async (t) => {
  const { a, read, edit } = await api(t);
  const loaded = (await a.call("GET", `/api/goals/${RUN}`)).data.notes as string;
  await edit({ notes: `${loaded}\n\nBring water.` });
  const text = read(RUN);
  assert.match(text, /# Targets\n\n- \[ \] Run 10 km\n\n# Notes\n\nStart slow\.\n\n## Routes\n\nRiver loop\.\n\nBring water\.\n$/);
});

test("areas are saved as a list, and the goal page shows when", async (t) => {
  const { a, read, edit } = await api(t);
  await edit({ areas: ["health", "work"], when: "this year" });
  assert.match(read(RUN), /areas: \[health, work\]/);
  const goal = await a.call("GET", `/api/goals/${RUN}`);
  assert.deepEqual([goal.data.areas, goal.data.when], [["health", "work"], "this year"]);
});

test("a goal may leave its life areas empty, also an older goal with one area", async (t) => {
  const { a, read, edit } = await api(t);
  const res = await edit({ areas: [] });
  assert.deepEqual([res.status, res.data.check], [200, undefined]);
  assert.doesNotMatch(read(RUN), /areas/);
  writeFileSync(join(a.root, RUN), read(RUN).replace("status: active", "status: active\narea: health"));
  await edit({ areas: [] });
  assert.doesNotMatch(read(RUN), /area/);
});

test("undo with the edit's id puts every field back", async (t) => {
  const { a, read, edit } = await api(t);
  const before = read(RUN);
  const res = await edit({ title: "Swim", notes: "New.", why: "Other." });
  await a.call("POST", "/api/undo", { id: res.data.undo_id });
  assert.equal(read(RUN), before);
});

test("a write that changes nothing says so, gives no undo id and logs nothing", async (t) => {
  const { a, read, edit } = await api(t);
  const before = [read(RUN), (await a.call("GET", "/api/log")).data.entries?.length];
  const res = await edit({ status: "active", why: "I want to feel strong.", title: "Run far" });
  const after = [read(RUN), (await a.call("GET", "/api/log")).data.entries?.length];
  assert.deepEqual([res.status, res.data.changed, res.data.undo_id, after], [200, [], undefined, before]);
});

test("a stale base is 409 and changes nothing", async (t) => {
  const { a, read, baseOf } = await api(t);
  const stale = await baseOf();
  await a.call("POST", "/api/goal-fields", { path: RUN, base: stale, status: "archived" });
  const after = read(RUN);
  const res = await a.call("POST", "/api/goal-fields", { path: RUN, base: stale, status: "done" });
  assert.deepEqual([res.status, res.data.error, read(RUN)], [409, "This goal changed since you read it.", after]);
});

const bad = [
  { name: "no fields", body: {}, status: 400, error: "Say which field to change." },
  { name: "an empty title", body: { title: "  " }, status: 400, error: "A goal needs a name." },
  { name: "a status that is not allowed", body: { status: "dreaming" }, status: 400, error: `"dreaming" is not a goal status.` },
  { name: "the old status later", body: { status: "later" }, status: 400, error: `"later" is not a goal status.` },
  { name: "a life area that is not there", body: { areas: ["nowhere"] }, status: 400, error: `No life area "nowhere".` },
  { name: "a field that is not text", body: { why: 5 }, status: 400, error: `"why" must be text.` },
  { name: "notes with a line that starts a section", body: { notes: "Fine.\n# Targets\n- [ ] Sneaky" }, status: 400, error: `The notes cannot have a line that starts with "# ". Use "## " instead.` },
  { name: "why with a line that starts a section", body: { why: "# Notes" }, status: 400, error: `The why cannot have a line that starts with "# ". Use "## " instead.` },
];

for (const c of bad) {
  test(`POST /api/goal-fields with ${c.name} is ${c.status} and changes nothing`, async (t) => {
    const { read, edit } = await api(t);
    const before = read(RUN);
    const res = await edit(c.body);
    assert.deepEqual([res.status, res.data.error, read(RUN)], [c.status, c.error, before]);
  });
}

test("POST /api/goal-fields without a base is 400", async (t) => {
  const { a, read } = await api(t);
  const before = read(RUN);
  const res = await a.call("POST", "/api/goal-fields", { path: RUN, status: "archived" });
  assert.deepEqual([res.status, res.data.error, read(RUN)], [400, `Missing "base".`, before]);
});

test("POST /api/goal-fields on a note that is not a goal is 400, on a missing goal 404", async (t) => {
  const { a, read } = await api(t);
  const planBase = createHash("sha256").update(read(PLAN)).digest("hex");
  const notGoal = await a.call("POST", "/api/goal-fields", { path: PLAN, base: planBase, title: "X" });
  const missing = await a.call("POST", "/api/goal-fields", { path: "goals/none.md", base: "none", title: "X" });
  assert.deepEqual([notGoal.status, notGoal.data.error, missing.status], [400, `${PLAN} is not a goal.`, 404]);
});
