import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadAll } from "../src/core/files.ts";
import { goalView } from "../src/reports/goals.ts";
import { startApi } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";

const RUN = "goals/run-far.md";
const SLEEP = "goals/sleep-well.md";
const COOK = "goals/cook.md";

function goal(root: string, path: string, title: string, body = "# Targets\n") {
  writeFileSync(join(root, path), `---\ntype: Goal\ntitle: ${title}\ndescription: A sample goal.\nstatus: active\nareas: [health]\n---\n\n${body}`);
}

function brain(bodies: { run?: string; sleep?: string } = {}): string {
  const root = makeBrain();
  goal(root, RUN, "Run far", bodies.run);
  goal(root, SLEEP, "Sleep well", bodies.sleep);
  goal(root, COOK, "Cook");
  return root;
}

const ties = (root: string, path: string) => goalView(loadAll(root), path)!.ties.map((x) => [x.path, x.kind]);

async function api(t: TestContext, root = brain()) {
  const a = await startApi({}, root);
  t.after(() => a.close());
  const read = (path: string) => readFileSync(join(root, path), "utf8");
  const tie = (kind: string, path = RUN, to = SLEEP) => a.call("POST", "/api/goal-ties", { path, to, kind });
  return { a, root, read, tie };
}

test("blocked by on one goal shows as blocking on the other, with its title and areas", () => {
  const root = brain({ run: "# Related\n\n- [Sleep well](sleep-well.md) · blocked by\n" });
  assert.deepEqual(goalView(loadAll(root), RUN)!.ties, [{ path: SLEEP, title: "Sleep well", areas: ["health"], kind: "blockedBy" }]);
  assert.deepEqual(ties(root, SLEEP), [[RUN, "blocking"]]);
});

const related = [
  { name: "a line with no word", line: "- [Sleep well](sleep-well.md)" },
  { name: "a line with other words", line: "- [Sleep well](sleep-well.md) · helps with" },
];

for (const c of related) {
  test(`${c.name} is related on both goals`, () => {
    const root = brain({ run: `# Related\n\n${c.line}\n` });
    assert.deepEqual([ties(root, RUN), ties(root, SLEEP)], [[[SLEEP, "related"]], [[RUN, "related"]]]);
  });
}

const roles = [
  { name: "a related line", line: "helps with", role: "helps with" },
  { name: "a blocked by line with more words", line: "blocked by · until spring", role: "until spring" },
  { name: "a blocked by line", line: "blocked by", role: undefined },
];

for (const c of roles) {
  test(`${c.name} carries its other words to both goals as the role`, () => {
    const notes = loadAll(brain({ run: `# Related\n\n- [Sleep well](sleep-well.md) · ${c.line}\n` }));
    assert.deepEqual([RUN, SLEEP].map((path) => goalView(notes, path)!.ties.map((tie) => tie.role)), [[c.role], [c.role]]);
  });
}

test("each goal shows its own words when both notes have a line", () => {
  const notes = loadAll(brain({ run: "# Related\n\n- [Sleep well](sleep-well.md) · helps with\n", sleep: "# Related\n\n- [Run far](run-far.md) · needs rest\n" }));
  assert.deepEqual([RUN, SLEEP].map((path) => goalView(notes, path)!.ties.map((tie) => tie.role)), [["helps with"], ["needs rest"]]);
});

test("two goals that each say blocked by both show it, one tie each", () => {
  const root = brain({ run: "# Related\n\n- [Sleep well](sleep-well.md) · blocked by\n", sleep: "# Related\n\n- [Run far](run-far.md) · Blocked by\n" });
  assert.deepEqual([ties(root, RUN), ties(root, SLEEP)], [[[SLEEP, "blockedBy"]], [[RUN, "blockedBy"]]]);
});

test("a plain line gives way to the other goal's blocked by", () => {
  const root = brain({ run: "# Related\n\n- [Sleep well](sleep-well.md)\n", sleep: "# Related\n\n- [Run far](run-far.md) · blocked by\n" });
  assert.deepEqual([ties(root, RUN), ties(root, SLEEP)], [[[SLEEP, "blocking"]], [[RUN, "blockedBy"]]]);
});

test("a tie to a deleted, archived or missing goal, or to the goal itself, is left out", () => {
  const root = brain({ run: "# Related\n\n- [Old](../.archive/old.md)\n- [Gone](gone.md) · blocked by\n- [Me](run-far.md)\n" });
  goal(root, ".archive/old.md", "Old", "# Related\n\n- [Run far](../goals/run-far.md)\n");
  assert.deepEqual(ties(root, RUN), []);
});

test("a tied goal is not in the related links too, and a tied note that is no goal stays there", () => {
  const root = brain({ run: "# Related\n\n- [Sleep well](sleep-well.md)\n- [Mats](../things/mats.md)\n" });
  writeFileSync(join(root, "things/mats.md"), "---\ntype: Thing\ntitle: Mats\ndescription: Sample mats.\n---\n\n# Notes\n");
  const view = goalView(loadAll(root), RUN)!;
  assert.deepEqual([view.related.map((l) => l.path), view.ties.map((x) => x.path)], [["things/mats.md"], [SLEEP]]);
});

test("POST /api/goal-ties blockedBy writes the line on this goal only", async (t) => {
  const { read, tie } = await api(t);
  const before = read(SLEEP);
  const res = await tie("blockedBy");
  assert.deepEqual([res.status, res.data.line], [200, "Blocked by Sleep well · undo"]);
  assert.match(read(RUN), /# Related\n\n- \[Sleep well\]\(sleep-well\.md\) · blocked by\n/);
  assert.equal(read(SLEEP), before);
});

test("POST /api/goal-ties blocking writes blocked by on the other goal only", async (t) => {
  const { root, read, tie } = await api(t);
  const before = read(RUN);
  await tie("blocking");
  assert.match(read(SLEEP), /# Related\n\n- \[Run far\]\(run-far\.md\) · blocked by\n/);
  assert.deepEqual([read(RUN), ties(root, RUN)], [before, [[SLEEP, "blocking"]]]);
});

test("a new tie replaces the old one in either note, and one undo puts both files back", async (t) => {
  const { a, root, read, tie } = await api(t);
  await tie("blockedBy");
  const before = [read(RUN), read(SLEEP)];
  const res = await tie("blocking");
  assert.doesNotMatch(read(RUN), /sleep-well/);
  assert.deepEqual([ties(root, RUN), ties(root, SLEEP)], [[[SLEEP, "blocking"]], [[RUN, "blockedBy"]]]);
  assert.match(res.data.undo_id, /^[0-9a-f]{8}$/);
  await a.call("POST", "/api/undo", { id: res.data.undo_id });
  assert.deepEqual([read(RUN), read(SLEEP)], before);
});

test("none removes the tie from both notes and keeps the other lines", async (t) => {
  const lines = "# Related\n\n- [Sleep well](sleep-well.md) · blocked by\n- [Cook](cook.md)\n";
  const { root, read, tie } = await api(t, brain({ run: lines, sleep: "# Related\n\n- [Run far](run-far.md)\n\n# Notes\n" }));
  const res = await tie("none");
  assert.equal(res.data.line, "Removed the link to Sleep well · undo");
  assert.deepEqual([ties(root, RUN), ties(root, SLEEP)], [[[COOK, "related"]], []]);
  assert.match(read(SLEEP), /# Related\n\n# Notes\n$/);
});

test("related keeps a line with other words as it is, and says nothing changed", async (t) => {
  const { read, tie } = await api(t, brain({ sleep: "# Related\n\n- [Run far](run-far.md) · helps with\n" }));
  const before = [read(RUN), read(SLEEP)];
  const res = await tie("related");
  assert.deepEqual([res.status, res.data.line, res.data.undo_id, read(RUN), read(SLEEP)], [200, "No change to Run far", undefined, ...before]);
});

test("a title with brackets still makes a line that reads back", async (t) => {
  const root = brain();
  goal(root, COOK, '"Cook [well], often"');
  const { tie } = await api(t, root);
  await tie("related", RUN, COOK);
  assert.deepEqual(ties(root, RUN), [[COOK, "related"]]);
});

const refused = [
  { name: "the goal itself", body: { path: RUN, to: RUN, kind: "related" }, status: 400, error: "A goal cannot link to itself." },
  { name: "a note that is not a goal", body: { path: RUN, to: "areas/health.md", kind: "related" }, status: 400, error: "areas/health.md is not a goal." },
  { name: "a goal that is not there", body: { path: RUN, to: "goals/none.md", kind: "related" }, status: 404, error: "No note at goals/none.md." },
  { name: "a kind it does not know", body: { path: RUN, to: SLEEP, kind: "parent" }, status: 400, error: `"kind" must be one of: related, blockedBy, blocking, none.` },
];

for (const c of refused) {
  test(`POST /api/goal-ties to ${c.name} is ${c.status} and changes nothing`, async (t) => {
    const { a, read } = await api(t);
    const before = read(RUN);
    const res = await a.call("POST", "/api/goal-ties", c.body);
    assert.deepEqual([res.status, res.data.error, read(RUN)], [c.status, c.error, before]);
  });
}
