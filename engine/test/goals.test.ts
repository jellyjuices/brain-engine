import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readNote } from "../src/core/files.ts";
import { areasOf, summary } from "../src/core/notes.ts";
import { relationsIn } from "../shared/relations/index.ts";
import { relationsOf } from "../src/core/index-links.ts";
import { check } from "../src/reports/reports.ts";
import { makeBrain } from "./fixture.ts";

const GOAL_BODY = "# Why\n\n# Targets\n\n- [ ] Run 5 km\n\n# Wins\n\n# Notes\n";
const DECISION_BODY = "# Rants\n\n# Buckets\n\n# Options\n\n# Decided\n";

function write(root: string, rel: string, front: string, body: string) {
  writeFileSync(join(root, rel), `---\n${front}\n---\n\n${body}`);
}

function goal(root: string, slug: string, extra = "areas: [fitness]", status = "active") {
  write(root, `goals/${slug}.md`, `type: Goal\ntitle: Goal ${slug}\ndescription: A sample goal.\nstatus: ${status}\n${extra}`, GOAL_BODY);
}

function messages(root: string, path: string): string {
  return check(root).find((r) => r.path === path)?.issues.map((i) => i.message).join(" | ") ?? "";
}

test("a Goal and a Decision with good fields pass check", () => {
  const root = makeBrain();
  goal(root, "run-far");
  write(root, "decisions/move-city.md", "type: Decision\ntitle: Move to a new city?\ndescription: A sample choice.\nstatus: open\ndecide_by: 2027-01-31\nsubjects: []\nareas: [home, money]", DECISION_BODY);
  assert.deepEqual(check(root), []);
});

test("Goal and Decision status, dates and sections are checked", () => {
  const root = makeBrain();
  goal(root, "run-far", "areas: [fitness]", "stable");
  write(root, "decisions/pick.md", "type: Decision\ntitle: Pick one?\ndescription: A sample choice.\nstatus: active\ndecide_by: soon\nareas: [home]", "# Rants\n");
  assert.match(messages(root, "goals/run-far.md"), /unknown status `stable`/);
  const decision = messages(root, "decisions/pick.md");
  assert.match(decision, /unknown status `active`/);
  assert.match(decision, /`decide_by` is not a date/);
  assert.match(decision, /missing section `# Options`/);
});

test("a decision must list at least 1 area, and a goal can have none", () => {
  const root = makeBrain();
  goal(root, "none", "areas: []");
  goal(root, "missing", "tags: []");
  const front = "type: Decision\ndescription: A sample choice.\nstatus: open";
  write(root, "decisions/none.md", `${front}\ntitle: None?\nareas: []`, DECISION_BODY);
  write(root, "decisions/missing.md", `${front}\ntitle: Missing?`, DECISION_BODY);
  goal(root, "four", "areas: [home, money, health, career]");
  goal(root, "six", "areas: [home, money, health, career, fitness, general]");
  goal(root, "ghost", "areas: [not-an-area]");
  assert.match(messages(root, "decisions/none.md"), /must list at least 1 area/);
  assert.match(messages(root, "decisions/missing.md"), /must list at least 1 area/);
  assert.equal(messages(root, "goals/none.md"), "");
  assert.equal(messages(root, "goals/missing.md"), "");
  assert.equal(messages(root, "goals/four.md"), "");
  assert.equal(messages(root, "goals/six.md"), "");
  assert.match(messages(root, "goals/ghost.md"), /area `not-an-area` has no note in areas\//);
});

test("areas on other types is checked only when present", () => {
  const root = makeBrain();
  write(root, "topics/plain.md", "type: Topic\ntitle: Plain\ndescription: No areas.", "# Notes\n");
  write(root, "topics/wide.md", "type: Topic\ntitle: Wide\ndescription: Many areas.\nareas: [home, money, health, career]", "# Notes\n");
  assert.equal(messages(root, "topics/plain.md"), "");
  assert.equal(messages(root, "topics/wide.md"), "");
});

test("the old single area still reads, and areas wins when both exist", () => {
  const root = makeBrain();
  goal(root, "old", "area: fitness");
  goal(root, "both", "area: fitness\nareas: [home, money]");
  assert.equal(messages(root, "goals/old.md"), "");
  assert.deepEqual(areasOf(readNote(root, "goals/old.md")), ["fitness"]);
  const both = readNote(root, "goals/both.md");
  assert.deepEqual(areasOf(both), ["home", "money"]);
  assert.equal(summary(both).area, "home");
  assert.equal(summary(readNote(root, "goals/old.md")).area, "fitness");
});

test("check warns on a goal that still has a parent, and names the command that changes it", () => {
  const root = makeBrain();
  goal(root, "top");
  goal(root, "child", "areas: [fitness]\nparent: top");
  assert.deepEqual(check(root), [{ path: "goals/child.md", issues: [{ level: "warn", message: "`parent` is from the old goals and does nothing. Run `brain migrate goals`" }] }]);
});

test("the old status later is unknown to check", () => {
  const root = makeBrain();
  goal(root, "swim", "areas: [fitness]", "later");
  assert.equal(messages(root, "goals/swim.md"), "unknown status `later`");
});

test("relation sections on goals and decisions parse into the index", () => {
  const root = makeBrain();
  write(root, "people/sam.md", "type: Person\ntitle: Sam\ndescription: A sample person.", "# Notes\n");
  write(root, "goals/run-far.md", "type: Goal\ntitle: Run far\ndescription: A sample goal.\nstatus: active\nareas: [fitness]", `${GOAL_BODY}\n# People\n\n- [Sam](../people/sam.md) · coach\n`);
  write(root, "decisions/race.md", "type: Decision\ntitle: Enter the race?\ndescription: A sample choice.\nstatus: open\nareas: [fitness]", `${DECISION_BODY}\n# Goals\n\n- [Run far](../goals/run-far.md)\n`);
  assert.deepEqual(relationsIn(readNote(root, "goals/run-far.md")).map((r) => [r.to, r.heading, r.role]), [["people/sam.md", "People", "coach"]]);
  const rels = relationsOf(root, "goals/run-far.md");
  assert.deepEqual(rels.out.map((r) => r.to), ["people/sam.md"]);
  assert.deepEqual(rels.in.map((r) => [r.from, r.heading]), [["decisions/race.md", "Goals"]]);
});
