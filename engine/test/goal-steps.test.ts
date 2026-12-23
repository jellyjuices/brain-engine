import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadAll } from "../src/core/files.ts";
import { goalView } from "../src/reports/goals.ts";
import { withApi } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";

const RUN = "goals/run-far.md";
const GOAL_LINK = "[Run far](../goals/run-far.md)";

function put(root: string, rel: string, front: string, body: string) {
  writeFileSync(join(root, rel), `---\n${front}\n---\n\n${body}`);
}

function goal(root: string, slug: string, body: string) {
  put(root, `goals/${slug}.md`, `type: Goal\ntitle: Goal ${slug}\ndescription: A sample goal.\nwhy: Because.\nstatus: active\nareas: [health]`, `# Why\n\n# Targets\n\n# To-dos\n\n${body}\n\n# Wins\n\n# Notes\n`);
}

function project(root: string, slug: string, todos: string[], relation = "") {
  put(root, `projects/${slug}.md`, `type: Project\ntitle: Project ${slug}\ndescription: A sample project.\nareas: [health]`, `# To-dos\n\n${todos.join("\n")}\n\n${relation}\n`);
}

const view = (root: string, path = RUN) => goalView(loadAll(root), path)!;

const towardOf = (root: string, path = RUN) => view(root, path).toward.map((s) => [s.text, s.done]);

test("a goal's own to-dos are steps", () => {
  const root = makeBrain();
  goal(root, "run-far", "- [x] Buy shoes · done 2026-04-02\n- [ ] Plan a route");
  assert.deepEqual(towardOf(root), [["Buy shoes", true], ["Plan a route", false]]);
});

test("a step carries its priority to the app", () => {
  const root = makeBrain();
  goal(root, "run-far", "- [ ] Book the race · priority high\n- [ ] Plan a route");
  const steps = view(root).toward.map((s) => [s.text, s.priority]);
  assert.deepEqual(steps, [["Book the race", "high"], ["Plan a route", undefined]]);
});

test("the to-dos of a project linked from the project side are to-dos of the goal", () => {
  const root = makeBrain();
  goal(root, "run-far", "");
  project(root, "race", ["- [x] Sign up · done 2026-04-02", "- [ ] Train", "- [ ] Pack"], `# Goals\n\n- ${GOAL_LINK}`);
  assert.deepEqual(towardOf(root), [["Sign up", true], ["Train", false], ["Pack", false]]);
});

test("the to-dos of a project linked from the goal side are to-dos of the goal", () => {
  const root = makeBrain();
  goal(root, "run-far", "");
  project(root, "race", ["- [x] Sign up · done 2026-04-02", "- [ ] Train"]);
  writeFileSync(join(root, RUN), readFileSync(join(root, RUN), "utf8") + "\n# Projects\n\n- [Project race](../projects/race.md)\n");
  assert.deepEqual(towardOf(root), [["Sign up", true], ["Train", false]]);
});

test("the to-dos of a project that is not linked are left out", () => {
  const root = makeBrain();
  goal(root, "run-far", "- [ ] One");
  project(root, "race", ["- [ ] Train"]);
  assert.deepEqual(towardOf(root), [["One", false]]);
});

test("a to-do in a linked project and marked toward the goal shows once", () => {
  const root = makeBrain();
  goal(root, "run-far", "- [ ] Own step");
  project(root, "race", [`- [ ] Train · toward ${GOAL_LINK}`, "- [ ] Pack"], `# Goals\n\n- ${GOAL_LINK}`);
  assert.deepEqual(towardOf(root).map(([text]) => text).sort(), ["Own step", "Pack", "Train"]);
});

const THEO = "[Theo Sample](../people/theo-sample.md)";

function theo(root: string) {
  put(root, "people/theo-sample.md", "type: Person\ntitle: Theo Sample\ndescription: A sample friend.", "# Notes\n");
}

const peopleAndTodos = (root: string) => [view(root).people.map((person) => [person.title, person.role]), view(root).toward.map((step) => step.text)];

test("a person linked under # People is in people, never in the to-dos", () => {
  const root = makeBrain();
  theo(root);
  goal(root, "run-far", `- [ ] Plan a route\n\n# People\n\n- ${THEO} · Benches 340 lb`);
  assert.deepEqual(peopleAndTodos(root), [[["Theo Sample", "Benches 340 lb"]], ["Plan a route"]]);
});

test("a checklist line under # To-dos that only names a person is a person, not a to-do", () => {
  const root = makeBrain();
  theo(root);
  goal(root, "run-far", `- [ ] ${THEO} · Benches 340 lb\n- [ ] Plan a route`);
  assert.deepEqual([...peopleAndTodos(root), view(root).next?.text], [[["Theo Sample", undefined]], ["Plan a route"], "Plan a route"]);
});

test("a person who is a line in a linked project does not show in the goal's to-dos", () => {
  const root = makeBrain();
  theo(root);
  goal(root, "run-far", "- [ ] Plan a route");
  project(root, "race", [`- [ ] ${THEO}`, "- [ ] Train"], `# Goals\n\n- ${GOAL_LINK}`);
  assert.deepEqual(view(root).toward.map((step) => step.text), ["Plan a route", "Train"]);
});

test("a to-do that names a person and has more words stays a to-do", () => {
  const root = makeBrain();
  theo(root);
  goal(root, "run-far", `- [ ] Call ${THEO}`);
  assert.deepEqual(view(root).toward.map((step) => step.text), [`Call ${THEO}`]);
});

test("a project linked to two goals gives its to-dos to both, and each goal keeps its own", () => {
  const root = makeBrain();
  goal(root, "run-far", "- [ ] Plan a route");
  goal(root, "warm-up", "- [x] Stretch · done 2026-03-02");
  project(root, "race", ["- [ ] Train"], `# Goals\n\n- ${GOAL_LINK}\n- [Goal warm-up](../goals/warm-up.md)`);
  assert.deepEqual([towardOf(root), towardOf(root, "goals/warm-up.md")], [[["Plan a route", false], ["Train", false]], [["Stretch", true], ["Train", false]]]);
});

test("steps are computed on read and no line is written to a note", () => {
  const root = makeBrain();
  goal(root, "run-far", "");
  project(root, "race", ["- [ ] Train"], `# Goals\n\n- ${GOAL_LINK}`);
  const before = readFileSync(join(root, RUN), "utf8");
  view(root);
  assert.equal(readFileSync(join(root, RUN), "utf8"), before);
});

test("a to-do added into a goal or project lands under its To-dos, and a project links to a goal in one call", () => withApi(async (a) => {
  const g = await a.call("POST", "/api/notes", { type: "Goal", title: "Run far", areas: ["fitness"] });
  const p = await a.call("POST", "/api/notes", { type: "Project", title: "Race day", areas: ["fitness"], relations: [{ to: g.data.path }] });
  await a.call("POST", "/api/add", { client_id: "t1", text: "Pick a race", kind: "todo", into: g.data.path });
  await a.call("POST", "/api/add", { client_id: "t2", text: "Book the bib", kind: "todo", into: p.data.path });
  assert.match(readFileSync(join(a.root, g.data.path), "utf8"), /# To-dos\n\n- \[ \] Pick a race\n/);
  assert.match(readFileSync(join(a.root, p.data.path), "utf8"), /# To-dos\n\n- \[ \] Book the bib\n/);
  assert.deepEqual(towardOf(a.root, g.data.path), [["Pick a race", false], ["Book the bib", false]]);
}));

test("add_relation from a project to a goal writes under # Goals", () => withApi(async (a) => {
  const g = await a.call("POST", "/api/notes", { type: "Goal", title: "Save more", areas: ["money"] });
  const r = await a.call("POST", "/api/relations", { from: "projects/garden-shed.md", to: g.data.path });
  assert.equal(r.data.created, true);
  assert.match(readFileSync(join(a.root, "projects/garden-shed.md"), "utf8"), /# Goals\n\n- \[Save more\]/);
}));
