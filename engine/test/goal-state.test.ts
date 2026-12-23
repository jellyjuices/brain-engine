import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { addDays, isDay } from "../shared/todos/index.ts";
import { goalState } from "../src/core/goal-state.ts";
import { loadAll, readNote } from "../src/core/files.ts";
import { goalsFor, goalTitlesNotDone } from "../src/helper/goal-lookup.ts";
import { list, search } from "../src/core/search.ts";
import { goalLists } from "../src/reports/goals.ts";
import { check } from "../src/reports/reports.ts";
import { sortSubjects } from "../src/sort/guess.ts";
import { now, startApi } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";

const RUN = "goals/run-far.md";
const YESTERDAY = addDays(now, -1);
const TOMORROW = addDays(now, 1);

function goal(root: string, slug: string, front: string, path = `goals/${slug}.md`): string {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), `---\ntype: Goal\ntitle: Goal ${slug}\n${front}\n---\n\n# Targets\n`);
  return path;
}

const states = [
  { front: "status: active", state: "active" },
  { front: "areas: []", state: "active" },
  { front: `status: paused\nback: ${TOMORROW}`, state: "paused" },
  { front: `status: paused\nback: ${now}`, state: "active" },
  { front: `status: paused\nback: ${YESTERDAY}`, state: "active" },
  { front: "status: paused", state: "paused" },
  { front: "status: paused\nback: in the spring", state: "paused" },
  { front: "status: paused\nback: 2026-02-31", state: "paused" },
  { front: `status: done\nstopped: ${YESTERDAY}`, state: "done" },
  { front: `status: archived\nstopped: ${YESTERDAY}`, state: "archived" },
];

for (const c of states) {
  test(`a goal with "${c.front.replace("\n", ", ")}" is ${c.state}`, () => {
    const root = makeBrain();
    assert.equal(goalState(readNote(root, goal(root, "run-far", c.front))), c.state);
  });
}

test("a goal in the archive folder is archived", () => {
  const root = makeBrain();
  assert.equal(goalState(readNote(root, goal(root, "old", "status: active", ".archive/old.md"))), "archived");
});

test("isDay takes a real date only", () => {
  assert.deepEqual(["2026-11-05", "2028-02-29", "2026-02-29", "2026-13-01", "soon", 20261105, undefined].map(isDay), [true, true, false, false, false, false, false]);
});

test("a goal in a list carries its state, its dates and its when", () => {
  const root = makeBrain();
  goal(root, "a", `status: paused\nback: ${now}\nwhen: in the summer`);
  goal(root, "b", `status: paused\nback: ${TOMORROW}`);
  goal(root, "c", `status: done\nstopped: ${YESTERDAY}`);
  const { goals, stopped: stops } = goalLists(loadAll(root));
  const pick = [...goals, ...stops].map(({ state, back, stopped, backToday, when }) => ({ state, back, stopped, backToday, when }));
  assert.deepEqual(pick, [
    { state: "active", back: now, stopped: undefined, backToday: true, when: "in the summer" },
    { state: "paused", back: TOMORROW, stopped: undefined, backToday: false, when: undefined },
    { state: "done", back: undefined, stopped: YESTERDAY, backToday: false, when: undefined },
  ]);
});

function mixedBrain(): string {
  const root = makeBrain();
  goal(root, "active", "status: active");
  goal(root, "back", `status: paused\nback: ${now}`);
  goal(root, "paused", `status: paused\nback: ${TOMORROW}`);
  goal(root, "done", "status: done");
  goal(root, "archived", "status: archived");
  return root;
}

const byStatus = [
  { status: "active", paths: ["goals/active.md", "goals/back.md", "projects/plan.md"] },
  { status: "paused", paths: ["goals/paused.md"] },
  { status: "done", paths: ["goals/done.md"] },
  { status: "archived", paths: [".archive/old.md", "goals/archived.md"] },
];

for (const { status, paths } of byStatus) {
  test(`Find and the list with status ${status} read a goal by its state today`, () => {
    const root = mixedBrain();
    goal(root, "old", "status: active", ".archive/old.md");
    writeFileSync(join(root, "projects/plan.md"), "---\ntype: Project\ntitle: Goal plan\ndescription: A sample plan.\nstatus: active\n---\n");
    const found = [list(root, { status }), search(root, "", { status }), search(root, "goal", { status })];
    assert.deepEqual(found.map((notes) => notes.map((n) => n.path).sort()), [paths, paths, paths]);
  });
}

test("a goal shows up in Find with status active on the day its pause ends, with no change to the note", (t) => {
  const root = mixedBrain();
  const active = () => search(root, "", { status: "active", type: "goal" }).map((n) => n.path).sort();
  assert.deepEqual(active(), ["goals/active.md", "goals/back.md"]);
  t.after(() => { process.env.BRAIN_TODAY = now; });
  process.env.BRAIN_TODAY = TOMORROW;
  assert.deepEqual(active(), ["goals/active.md", "goals/back.md", "goals/paused.md"]);
});

test("only active goals are suggested, by the helper and by the guess for a to-do", async () => {
  const root = mixedBrain();
  const notes = loadAll(root);
  const goals = ["goals/active.md", "goals/back.md"];
  assert.deepEqual((await goalsFor(root, notes, "anything")).map((g) => g.path), goals);
  assert.deepEqual(sortSubjects(notes).map((s) => s.path).filter((p) => p.startsWith("goals/")), goals);
});

test("a goal idea still counts as known when that goal is paused or archived, not when it is done", () => {
  assert.deepEqual(goalTitlesNotDone(loadAll(mixedBrain())).sort(), ["Goal active", "Goal archived", "Goal back", "Goal paused"]);
});

async function api(t: TestContext, root = makeBrain()) {
  const a = await startApi({}, root);
  t.after(() => a.close());
  const read = (path = RUN) => readFileSync(join(root, path), "utf8");
  const edit = async (body: object, path = RUN) => {
    const base = (await a.call("GET", `/api/notes/${path}`)).data.hash;
    return a.call("POST", "/api/goal-fields", { path, base, ...body });
  };
  return { a, root, read, edit };
}

async function goalApi(t: TestContext, front = "status: active") {
  const root = makeBrain();
  goal(root, "run-far", front);
  return api(t, root);
}

test("the by-goal view leaves out a to-do when every goal it is toward has stopped", async (t) => {
  const root = mixedBrain();
  const toward = (slug: string) => `· toward [Goal](../goals/${slug}.md)`;
  writeFileSync(join(root, "projects/plan.md"), `---\ntype: Project\ntitle: Plan\ndescription: A sample plan.\n---\n\n# To-dos\n\n- [ ] One ${toward("active")}\n- [ ] Two ${toward("back")}\n- [ ] Three ${toward("paused")}\n- [ ] Four ${toward("done")} ${toward("active")}\n- [ ] Five ${toward("gone")}\n`);
  const { a } = await api(t, root);
  const texts = async (view: string) => (await a.call("GET", `/api/todos?view=${view}`)).data.items.map((i: { text: string }) => i.text);
  assert.deepEqual([await texts("by-goal"), (await texts("all")).length], [["Five", "Four", "One", "Two"], 5]);
});

test("the by-goal view gives a to-do each active goal whose note it sits in or that it is toward", async (t) => {
  const root = mixedBrain();
  const line = (path: string, text: string) => writeFileSync(join(root, path), `${readFileSync(join(root, path), "utf8")}\n# To-dos\n\n- [ ] ${text}\n`);
  line("goals/active.md", "In active · toward [Goal](back.md)");
  line("goals/back.md", "In back · toward [Goal](paused.md)");
  line("goals/paused.md", "In paused");
  line("goals/done.md", "In done");
  line("goals/archived.md", "In archived");
  const { a } = await api(t, root);
  const { data } = await a.call("GET", "/api/todos?view=by-goal");
  assert.deepEqual(data.items.map((i: { text: string; goals: string[] }) => [i.text, i.goals]), [["In active", ["Goal active", "Goal back"]], ["In back", ["Goal back"]]]);
});

test("a pause saves the date to come back, and bring back clears it", async (t) => {
  const { read, edit } = await goalApi(t);
  const res = await edit({ status: "paused", back: TOMORROW });
  assert.equal(res.status, 200);
  assert.match(read(), new RegExp(`status: paused\nback: ${TOMORROW}\n`));
  await edit({ status: "active" });
  assert.match(read(), /status: active\n---/);
});

test("back alone moves the date of a paused goal", async (t) => {
  const { read, edit } = await goalApi(t, `status: paused\nback: ${TOMORROW}`);
  const next = addDays(now, 9);
  assert.deepEqual((await edit({ back: next })).data.changed, ["back"]);
  assert.match(read(), new RegExp(`back: ${next}\n`));
});

for (const status of ["done", "archived"]) {
  test(`${status} saves the date it stopped, clears back, and undo puts both back`, async (t) => {
    const { a, read, edit } = await goalApi(t, `status: paused\nback: ${TOMORROW}`);
    const before = read();
    const res = await edit({ status });
    assert.match(read(), new RegExp(`status: ${status}\nstopped: ${now}\n---`));
    await a.call("POST", "/api/undo", { id: res.data.undo_id });
    assert.equal(read(), before);
  });
}

test("done again keeps the first date, and a pause after done clears it", async (t) => {
  const { read, edit } = await goalApi(t, `status: done\nstopped: ${YESTERDAY}`);
  assert.deepEqual((await edit({ status: "done" })).data.changed, []);
  await edit({ status: "paused", back: TOMORROW });
  assert.doesNotMatch(read(), /stopped/);
});

const refused = [
  { name: "no date", body: { status: "paused" }, error: "A pause needs a date to come back." },
  { name: "an empty date", body: { status: "paused", back: " " }, error: "A pause needs a date to come back." },
  { name: "words for a date", body: { status: "paused", back: "spring" }, error: `"spring" is not a date. Use one like 2026-05-04.` },
  { name: "the date of today", body: { status: "paused", back: now }, error: "The date to come back must be after today." },
  { name: "an earlier date", body: { status: "paused", back: YESTERDAY }, error: "The date to come back must be after today." },
  { name: "a date on an active goal", body: { back: TOMORROW }, error: "Only a paused goal has a date to come back." },
];

for (const c of refused) {
  test(`a goal edit with ${c.name} is 400 and changes nothing`, async (t) => {
    const { read, edit } = await goalApi(t);
    const before = read();
    const res = await edit(c.body);
    assert.deepEqual([res.status, res.data.error, read()], [400, c.error, before]);
  });
}

test("a note save follows the same rules for the status of a goal", async (t) => {
  const { a, read } = await goalApi(t);
  const save = async (status: string) => a.call("PUT", `/api/notes/${RUN}`, { base: (await a.call("GET", `/api/notes/${RUN}`)).data.hash, status });
  assert.equal((await save("paused")).data.error, "A pause needs a date to come back.");
  assert.equal((await save("later")).data.error, `"status" must be one of: active, paused, done, archived.`);
  assert.equal((await save("done")).status, 200);
  assert.match(read(), new RegExp(`status: done\nstopped: ${now}\n`));
});

test("a goal is made from a title only, with no life area, and check has no problem with it", async (t) => {
  const { a, root } = await api(t);
  const res = await a.call("POST", "/api/notes", { type: "Goal", title: "Get strong" });
  assert.deepEqual([res.status, res.data.path, res.data.check], [200, "goals/get-strong.md", undefined]);
  const view = (await a.call("GET", "/api/goals/get-strong")).data;
  assert.deepEqual([view.areas, view.state, check(root)], [[], "active", []]);
});

test("a new goal takes no pause without a date and no old status", async (t) => {
  const { a, root } = await api(t);
  const make = (status: string) => a.call("POST", "/api/notes", { type: "Goal", title: "Get strong", fields: { status } });
  assert.deepEqual([(await make("paused")).status, (await make("later")).status, existsSync(join(root, "goals/get-strong.md"))], [400, 400, false]);
});

const checked = [
  { front: "status: paused", message: "a paused goal needs `back`, the date it comes back" },
  { front: "status: paused\nback: spring", message: "`back` is not a date (use YYYY-MM-DD)" },
  { front: "status: done\nstopped: 2026-02-31", message: "`stopped` is not a date (use YYYY-MM-DD)" },
];

for (const c of checked) {
  test(`check warns on a goal with "${c.front.replace("\n", ", ")}"`, () => {
    const root = makeBrain();
    goal(root, "run-far", c.front);
    assert.deepEqual(check(root).flatMap((r) => r.issues), [{ level: "warn", message: c.message }]);
  });
}

test("check takes the new states, also when the brain's own list is old", () => {
  const root = mixedBrain();
  const types = join(root, ".schema/types.yaml");
  writeFileSync(types, readFileSync(types, "utf8").replace(/^goal_status: .*$/m, "goal_status: [active, later, done]"));
  assert.deepEqual(check(root), []);
});
