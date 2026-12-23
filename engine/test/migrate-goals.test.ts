import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { migrateGoals, runGoals } from "../migrations/2026-12-23-goals.ts";
import { oneDayIn } from "../migrations/goals/one-day.ts";
import { loadAll, readNote } from "../src/core/files.ts";
import { readLog, undoLast } from "../src/core/log.ts";
import { parse } from "../src/core/notes.ts";
import { goalTies } from "../src/todos/goal-ties.ts";
import { now } from "./api-helpers.ts";
import { BIN, makeBrain } from "./fixture.ts";

const TYPES = ".schema/types.yaml";
const TEMPLATE = ".templates/goal.md";
const NEW_GOAL = "---\ntype: Goal\ntitle: Cook well\nstatus: paused\nback: 2027-03-01\nwhen: 2027-07-01\n---\n\n# Targets\n\n- [ ] Bread\n";

const OLD_GOALS: Record<string, string> = {
  "goals/run-far.md": "---\ntype: Goal\ntitle: Run far\ndescription: A sample goal.\nstatus: active\nwhen: in the summer\nareas: [fitness]\n---\n\n# Why\n\nIt feels good.\n\n# Targets\n\n- [ ] Run 5 km\n",
  "goals/sprint.md": '---\n# my own note\ntype: Goal\ntitle: "Sprint: fast"\nstatus: active # still\nparent: run-far # the big one\ncolour: [a,   b]\n---\n\n# Targets\n\n- [ ] 100 m\n\n# Related\n\n- [Sam](../people/sam.md) · coach\n\n# Notes\n\nKeep  this.\n',
  "goals/swim.md": "---\r\ntype: Goal\r\ntitle: Swim\r\nstatus: later\r\nparent: \"[Run far](run-far.md)\"\r\nwhen: dec 5\r\n---\r\nBy hand, with no heading.\r\n\r\n* a star line",
  "goals/tied.md": "---\ntype: Goal\ntitle: Tied\nstatus: active\nparent: run-far\n---\n\n# Related\n\n- [Run far](run-far.md) · blocked by\n",
  "goals/orphan.md": "---\ntype: Goal\ntitle: Orphan\nstatus: active\nparent: nowhere\n---\n\n# Targets\n",
  "goals/old-win.md": "---\ntype: Goal\ntitle: Old win\nstatus: done\n---\n\n# Targets\n\n- [x] First · done 2026-03-01\n- [ ] Second\n  - [x] Row · done 2026-05-01\n",
  "goals/no-tick.md": "---\ntype: Goal\ntitle: No tick\nstatus: done\n---\n",
  "goals/stopped.md": "---\ntype: Goal\ntitle: Stopped\nstatus: done\nstopped: 2026-01-02\n---\n",
  "goals/cook.md": NEW_GOAL,
  ".archive/walk.md": "---\ntype: Goal\ntitle: Walk\nstatus: later\n---\n\n# Targets\n",
};

const text = (root: string, path: string) => readFileSync(join(root, path), "utf8");

function brainWith(files: Record<string, string>): string {
  const root = makeBrain();
  for (const [path, words] of Object.entries(files)) writeFileSync(join(root, path), words);
  return root;
}

function oldBrain(files = OLD_GOALS): string {
  const root = brainWith(files);
  writeFileSync(join(root, TYPES), `# my own line\n${text(root, TYPES).replace(/^goal_status: .*$/m, "goal_status: [active, later, done] # mine")}`);
  writeFileSync(join(root, TEMPLATE), text(root, TEMPLATE).replace("areas: []", "areas: [general]"));
  return root;
}

const allText = (root: string) => [...Object.keys(OLD_GOALS), TYPES, TEMPLATE].map((path) => text(root, path));
const metaOf = (root: string, path: string) => readNote(root, path).meta;

function said(root: string, write = false): string[] {
  const lines: string[] = [];
  assert.equal(runGoals(root, write, (line) => lines.push(line)), 0);
  return lines;
}

test("the dry run names each change in plain words and writes nothing", () => {
  const root = oldBrain();
  const before = allText(root);
  assert.deepEqual(said(root), [
    `.archive/walk.md: \`status: later\` becomes \`archived\`, stopped on ${now}`,
    `goals/no-tick.md: stopped on ${now}, because it has no tick`,
    "goals/old-win.md: stopped on 2026-05-01, the date of its latest tick",
    "goals/orphan.md: `parent: nowhere` goes with no link, because there is no such goal",
    "goals/sprint.md: `parent` becomes Related to Run far",
    "goals/swim.md: `parent` becomes Related to Run far",
    `goals/swim.md: \`status: later\` becomes \`archived\`, stopped on ${now}`,
    "goals/swim.md: `when: dec 5` becomes 2026-12-05",
    "goals/tied.md: `parent` goes, because the goal has a link with Run far",
    ".schema/types.yaml: `goal_status` becomes [active, paused, done, archived]",
    ".templates/goal.md: `areas` becomes []",
    "Dry run. Add --write to apply.",
  ]);
  assert.deepEqual([allText(root), readLog(root)], [before, []]);
});

test("--write gives each goal its new fields", () => {
  const root = oldBrain();
  assert.equal(said(root, true).at(-1), "Done. One undo takes all of it back.");
  const stops = ["goals/swim.md", "goals/no-tick.md", "goals/old-win.md", "goals/stopped.md", ".archive/walk.md"].map((path) => [metaOf(root, path).status, metaOf(root, path).stopped]);
  assert.deepEqual(stops, [["archived", now], ["done", now], ["done", "2026-05-01"], ["done", "2026-01-02"], ["archived", now]]);
  assert.deepEqual([metaOf(root, "goals/swim.md").when, metaOf(root, "goals/run-far.md").when], ["2026-12-05", "in the summer"]);
  assert.deepEqual(loadAll(root).filter((n) => "parent" in n.meta), []);
  assert.match(text(root, TYPES), /^# my own line\n[^]*^goal_status: \[active, paused, done, archived\] # mine$/m);
  assert.match(text(root, TEMPLATE), /^areas: \[\]$/m);
});

test("each subgoal is tied to its parent once, and an older tie keeps its kind", () => {
  const root = oldBrain();
  migrateGoals(root, { write: true });
  const notes = loadAll(root);
  const ties = goalTies(notes, notes.find((n) => n.path === "goals/run-far.md")!);
  assert.deepEqual(ties.map((tie) => [tie.path, tie.kind]), [["goals/sprint.md", "related"], ["goals/swim.md", "related"], ["goals/tied.md", "blocking"]]);
  assert.equal(text(root, "goals/tied.md").match(/run-far/g)?.length, 1);
  assert.equal(text(root, "goals/run-far.md"), OLD_GOALS["goals/run-far.md"]);
});

test("it loses no body line and no other field, and keeps comments and line ends", () => {
  const root = oldBrain();
  migrateGoals(root, { write: true });
  const changing = new Set(["parent", "status", "stopped", "when"]);
  const others = (meta: Record<string, unknown>) => Object.entries(meta).filter(([key]) => !changing.has(key));
  for (const [path, was] of Object.entries(OLD_GOALS)) {
    const old = parse(was);
    const fresh = readNote(root, path);
    const left = fresh.body.split("\n");
    for (const line of old.body.split("\n")) assert.ok(left.splice(left.indexOf(line), 1)[0] === line, `${path} lost "${line}"`);
    assert.deepEqual(left.filter((line) => line && line !== "# Related" && !line.startsWith("- [Run far]")), [], path);
    assert.deepEqual(others(fresh.meta), others(old.meta), path);
  }
  assert.match(text(root, "goals/sprint.md"), /^---\n# my own note\ntype: Goal\ntitle: "Sprint: fast"\nstatus: active # still\n# the big one\ncolour: \[a, {3}b\]\n---\n/);
  assert.doesNotMatch(text(root, "goals/swim.md"), /[^\r]\n/);
  assert.equal(text(root, "goals/cook.md"), NEW_GOAL);
});

test("a second run says that nothing is left to change", () => {
  const root = oldBrain();
  migrateGoals(root, { write: true });
  const after = allText(root);
  assert.deepEqual([said(root), said(root, true)], [["Nothing is left to change."], ["Nothing is left to change."]]);
  assert.deepEqual([allText(root), readLog(root).length], [after, 1]);
});

test("one undo puts every file back", () => {
  const root = oldBrain();
  const before = allText(root);
  migrateGoals(root, { write: true });
  assert.notDeepEqual(allText(root), before);
  undoLast(root);
  assert.deepEqual(allText(root), before);
});

test("a goal with bad YAML is named and skipped, its subgoal keeps parent, and the rest still run", () => {
  const bad = "---\ntype: Goal\ntitle: [Broken\nstatus: later\n---\n\n# Targets\n";
  const root = brainWith({
    "goals/broken.md": bad,
    ".archive/gone.md": bad,
    ".archive/person.md": bad.replace("Goal", "Person"),
    "goals/child.md": "---\ntype: Goal\ntitle: Child\nstatus: later\nparent: broken\n---\n",
  });
  const { changes, kept } = migrateGoals(root, { write: true });
  assert.deepEqual(changes.map((c) => c.path), ["goals/child.md"]);
  assert.deepEqual(kept.map((c) => c.path), ["goals/child.md", ".archive/gone.md", "goals/broken.md"]);
  assert.match(kept[2]!.what, /^skipped, because its front matter is not valid YAML/);
  assert.deepEqual([text(root, "goals/broken.md"), metaOf(root, "goals/child.md").parent, metaOf(root, "goals/child.md").status], [bad, "broken", "archived"]);
});

test("two goals that are each other's parent get one tie, and a goal that is its own parent gets none", () => {
  const goal = (parent: string) => `---\ntype: Goal\ntitle: ${parent} child\nstatus: active\nparent: ${parent}\n---\n`;
  const root = brainWith({ "goals/a.md": goal("b"), "goals/b.md": goal("a"), "goals/c.md": goal("c") });
  migrateGoals(root, { write: true });
  assert.deepEqual(["a", "b", "c"].map((slug) => text(root, `goals/${slug}.md`).match(/^- \[/gm)?.length ?? 0), [1, 0, 0]);
});

test("a subgoal of a goal in the archive folder links to it there", () => {
  const root = brainWith({ ".archive/walk.md": OLD_GOALS[".archive/walk.md"]!, "goals/hike.md": "---\ntype: Goal\ntitle: Hike\nstatus: active\nparent: walk\n---\n" });
  migrateGoals(root, { write: true });
  assert.match(text(root, "goals/hike.md"), /\n# Related\n\n- \[Walk\]\(\.\.\/\.archive\/walk\.md\)\n$/);
});

test("front matter in a form the command cannot change stays, and the output says so", () => {
  const flow = "---\n{type: Goal, title: Flow, status: later}\n---\n";
  const root = brainWith({ "goals/flow.md": flow });
  const { changes, kept } = migrateGoals(root, { write: true });
  assert.deepEqual([changes, kept.map((c) => c.path), text(root, "goals/flow.md")], [[], ["goals/flow.md"], flow]);
  assert.match(kept[0]!.what, /Change it by hand/);
});

test("the status list and the template stay when the owner changed them, and the output says so", () => {
  const root = oldBrain({});
  writeFileSync(join(root, TYPES), text(root, TYPES).replace("[active, later, done]", "[active, later, done, someday]"));
  writeFileSync(join(root, TEMPLATE), text(root, TEMPLATE).replace("[general]", "[health]"));
  const before = [text(root, TYPES), text(root, TEMPLATE)];
  assert.deepEqual(said(root, true), ["Nothing is left to change.", ".schema/types.yaml: `goal_status` stays, because it is your own", ".templates/goal.md: `areas` stays, because it is your own"]);
  assert.deepEqual([text(root, TYPES), text(root, TEMPLATE)], before);
});

test("a brain from today's starter needs no change", () => {
  assert.deepEqual(migrateGoals(makeBrain()), { changes: [], kept: [], wrote: false });
});

const phrases = [
  { words: "dec 5", day: "2026-12-05" },
  { words: "March 3", day: "2027-03-03" },
  { words: "Friday", day: "2026-11-06" },
  { words: "tomorrow", day: "2026-11-06" },
  { words: "sunset", day: undefined },
  { words: "month end", day: undefined },
  { words: "marathon 5", day: undefined },
  { words: "tuesday 5", day: undefined },
  { words: "monday or tuesday", day: undefined },
  { words: "feb 30", day: undefined },
  { words: "2027-13-45", day: undefined },
  { words: "in the summer", day: undefined },
  { words: "someday", day: undefined },
];

for (const { words, day } of phrases) {
  test(`"${words}" is ${day ?? "no one day"}`, () => {
    assert.equal(oneDayIn(words), day);
  });
}

test("brain migrate goals runs it, and writes only with --write", () => {
  const root = oldBrain();
  const run = (...args: string[]) => execFileSync(process.execPath, ["--disable-warning=ExperimentalWarning", BIN, "migrate", "goals", ...args], { encoding: "utf8", env: { ...process.env, BRAIN_HOME: root } });
  assert.match(run(), /Dry run\. Add --write to apply\.\n$/);
  assert.equal(metaOf(root, "goals/swim.md").status, "later");
  run("--write");
  assert.equal(metaOf(root, "goals/swim.md").status, "archived");
  assert.deepEqual(readdirSync(join(root, "goals")).filter((name) => name.startsWith(".tmp")), []);
});
