import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startApi } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";

const LIFT = "goals/lift-more.md";
const TODAY = "2026-11-05";
const HEAD = `---\n# written by hand\ntype:   Goal\ntitle: 'Lift more'\nstatus: active\nareas:\n  - fitness\n---\n\n\n# Why\n\nTo feel strong.  \n\n# Targets\n\n`;
const TAIL = "\n\n# To-dos\n\n* a loose   line\n- [ ] Squat\n\n# Wins\n\n- 2025-09-06 · First session\n";
const TARGETS = `- [ ] Squat
  - [x] 275 lb × 8 · done 2026-10-18
  - [ ] 285 lb × 8 · due 2027-01-10

  - [ ] 300 lb × 8
  a hand-written line
- [ ] Bench
\t- [ ] 285 lb × 8
- [ ] Wear the green shirt
- [x] Run 5 km · done 2026-03-05`;

const note = (targets: string) => HEAD + targets + TAIL;

async function goalApi(t: TestContext, targets = TARGETS, lineEnd = "\n") {
  const root = makeBrain();
  const file = join(root, LIFT);
  writeFileSync(file, note(targets).replaceAll("\n", lineEnd));
  const a = await startApi({}, root);
  t.after(() => a.close());
  const read = () => readFileSync(file, "utf8");
  const post = (path: string, body: object) => a.call("POST", path, { path: LIFT, ...body });
  return { read, post };
}

const writes = [
  {
    name: "cross-off with a row ticks only that row, and the target stays open",
    path: "/api/cross-off",
    body: { text: "Squat", row: "300 lb × 8" },
    want: TARGETS.replace("- [ ] 300 lb × 8", `- [x] 300 lb × 8 · done ${TODAY}`),
  },
  {
    name: "cross-off finds the row under the target it names, and keeps its tab",
    path: "/api/cross-off",
    body: { text: "Bench", row: "285 lb × 8" },
    want: TARGETS.replace("\t- [ ] 285 lb × 8", `\t- [x] 285 lb × 8 · done ${TODAY}`),
  },
  {
    name: "a new target lands at the end of # Targets with its rows",
    path: "/api/targets",
    body: { text: "Deadlift", rows: [{ text: "315 lb × 5" }, { text: "Two\nlines · here" }] },
    want: `${TARGETS}\n- [ ] Deadlift\n  - [ ] 315 lb × 5\n  - [ ] Two lines - here`,
  },
  {
    name: "a new target needs no rows",
    path: "/api/targets",
    body: { text: "Deadlift" },
    want: `${TARGETS}\n- [ ] Deadlift`,
  },
  {
    name: "a change renames the target and a row, and the row keeps its date",
    path: "/api/targets",
    body: { was: "Squat", text: "Back squat", rows: [{ was: "285 lb × 8", text: "290 lb × 8" }, { was: "300 lb × 8", text: "300 lb × 8" }] },
    want: TARGETS.replace("- [ ] Squat", "- [ ] Back squat").replace("285 lb × 8 · due", "290 lb × 8 · due"),
  },
  {
    name: "an open row left out is removed, and the ticked row stays",
    path: "/api/targets",
    body: { was: "Squat", text: "Squat", rows: [{ was: "300 lb × 8", text: "300 lb × 8" }] },
    want: TARGETS.replace("  - [ ] 285 lb × 8 · due 2027-01-10\n", ""),
  },
  {
    name: "an empty list of rows removes each open row, and the ticked row stays",
    path: "/api/targets",
    body: { was: "Squat", text: "Squat", rows: [] },
    want: TARGETS.replace("  - [ ] 285 lb × 8 · due 2027-01-10\n", "").replace("  - [ ] 300 lb × 8\n", ""),
  },
  {
    name: "a change with no rows leaves the rows as they are",
    path: "/api/targets",
    body: { was: "Squat", text: "Back squat" },
    want: TARGETS.replace("- [ ] Squat", "- [ ] Back squat"),
  },
  {
    name: "a new row lands after the row before it",
    path: "/api/targets",
    body: { was: "Squat", text: "Squat", rows: [{ was: "285 lb × 8", text: "285 lb × 8" }, { text: "290 lb × 8" }, { was: "300 lb × 8", text: "300 lb × 8" }] },
    want: TARGETS.replace("due 2027-01-10\n", "due 2027-01-10\n  - [ ] 290 lb × 8\n"),
  },
  {
    name: "a new row can come first",
    path: "/api/targets",
    body: { was: "Bench", text: "Bench", rows: [{ text: "275 lb × 8" }, { was: "285 lb × 8", text: "285 lb × 8" }] },
    want: TARGETS.replace("- [ ] Bench\n", "- [ ] Bench\n  - [ ] 275 lb × 8\n"),
  },
  {
    name: "the rows take the new order and keep their dates",
    path: "/api/targets",
    body: { was: "Squat", text: "Squat", rows: [{ text: "300 lb × 8" }, { text: "285 lb × 8" }] },
    want: TARGETS.replace("285 lb × 8 · due 2027-01-10\n\n  - [ ] 300 lb × 8", "300 lb × 8\n\n  - [ ] 285 lb × 8 · due 2027-01-10"),
  },
  {
    name: "a first row on a target with none lands under that target",
    path: "/api/targets",
    body: { was: "Wear the green shirt", text: "Wear the green shirt", rows: [{ text: "Size M" }] },
    want: TARGETS.replace("green shirt\n", "green shirt\n  - [ ] Size M\n"),
  },
  {
    name: "remove takes the target out with all its rows, ticked ones too",
    path: "/api/targets",
    body: { was: "Squat", remove: true },
    want: `\n  a hand-written line\n${TARGETS.slice(TARGETS.indexOf("- [ ] Bench"))}`,
  },
  {
    name: "remove takes a ticked target out",
    path: "/api/targets",
    body: { was: "Run 5 km", remove: true },
    want: TARGETS.replace("\n- [x] Run 5 km · done 2026-03-05", ""),
  },
];

for (const c of writes) {
  test(`${c.name}, with each other line as it was, and undo puts the note back`, async (t) => {
    const { read, post } = await goalApi(t);
    const res = await post(c.path, c.body);
    assert.deepEqual([res.status, read()], [200, note(c.want)]);
    await post("/api/undo", { id: res.data.undo_id });
    assert.equal(read(), note(TARGETS));
  });
}

test("a target whose last open row is ticked can be ticked itself", async (t) => {
  const { read, post } = await goalApi(t, "- [ ] Bench\n  - [ ] 285 lb × 8");
  await post("/api/cross-off", { text: "Bench", row: "285 lb × 8" });
  const res = await post("/api/cross-off", { text: "Bench" });
  assert.deepEqual([res.data.line, read()], ["Done: Bench · undo", note(`- [x] Bench · done ${TODAY}\n  - [x] 285 lb × 8 · done ${TODAY}`)]);
});

test("a change that changes nothing says so and gives no undo id", async (t) => {
  const { read, post } = await goalApi(t);
  const res = await post("/api/targets", { was: "Bench", text: "Bench", rows: [{ was: "285 lb × 8", text: "285 lb × 8" }] });
  assert.deepEqual([res.data.line, res.data.undo_id, read()], ["No change to Bench", undefined, note(TARGETS)]);
});

test("a note with Windows line ends keeps them", async (t) => {
  const { read, post } = await goalApi(t, "- [ ] Bench", "\r\n");
  await post("/api/cross-off", { text: "Bench" });
  assert.equal(read(), note(`- [x] Bench · done ${TODAY}`).replaceAll("\n", "\r\n"));
});

const TWINS = "- [ ] Squat\n  - [ ] 285 lb\n  - [ ] 285 lb\n- [ ] Bench\n- [ ] Bench";

const refused = [
  { name: "a row that is not there", path: "/api/cross-off", body: { text: "Squat", row: "500 lb × 8" }, error: 'No open row matches "500 lb × 8" in "Squat".' },
  { name: "a row that is ticked already", path: "/api/cross-off", body: { text: "Squat", row: "275 lb × 8" }, error: 'No open row matches "275 lb × 8" in "Squat".' },
  { name: "an empty row", path: "/api/cross-off", body: { text: "Squat", row: "" }, error: 'Missing "row".' },
  { name: "a target with open rows", path: "/api/cross-off", body: { text: "Squat" }, error: '"Squat" has open rows. Tick a row, or remove the open rows first.' },
  { name: "2 open rows with the same words", twins: true, path: "/api/cross-off", body: { text: "Squat", row: "285 lb" }, error: '2 open rows read "285 lb" in "Squat". Change the words of one first.' },
  { name: "a change of a target that is not there", path: "/api/targets", body: { was: "Row", text: "Row" }, error: 'No target matches "Row".' },
  { name: "a change of a doubled target", twins: true, path: "/api/targets", body: { was: "Bench", text: "Press" }, error: '2 targets read "Bench". Change the words of one first.' },
  { name: "a removal of a target that is not there", path: "/api/targets", body: { was: "Row", remove: true }, error: 'No target matches "Row".' },
  { name: "a removal of a doubled target", twins: true, path: "/api/targets", body: { was: "Bench", remove: true }, error: '2 targets read "Bench". Change the words of one first.' },
  { name: "a removal with no name", path: "/api/targets", body: { remove: true }, error: 'Missing "was".' },
  { name: "a new target with the name of an open one", path: "/api/targets", body: { text: "Bench" }, error: 'This goal already has a target "Bench".' },
  { name: "a rename to the name of an open target", path: "/api/targets", body: { was: "Squat", text: "Bench" }, error: 'This goal already has a target "Bench".' },
  { name: "a change of a row that is not there", path: "/api/targets", body: { was: "Bench", text: "Bench", rows: [{ was: "300 lb", text: "310 lb" }] }, error: 'No open row matches "300 lb" in "Bench".' },
  { name: "2 rows with the same words", path: "/api/targets", body: { text: "Row", rows: [{ text: "100 lb" }, { text: " 100 lb " }] }, error: 'Two rows read "100 lb". Change the words of one.' },
  { name: "a row with only spaces", path: "/api/targets", body: { text: "Row", rows: [{ text: "  " }] }, error: "Say the words of each row." },
  { name: "rows that are not a list", path: "/api/targets", body: { text: "Row", rows: "100 lb" }, error: '"rows" must be a list.' },
];

async function refusals(t: TestContext, cases: typeof refused, targets: string) {
  const { read, post } = await goalApi(t, targets);
  const replies = await Promise.all(cases.map((c) => post(c.path, c.body)));
  assert.deepEqual(replies.map((r) => [r.status, r.data.error]), cases.map((c) => [400, c.error]));
  assert.equal(read(), note(targets));
}

test("a bad row, target or rows list is refused in plain words and changes nothing", (t) => refusals(t, refused.filter((c) => !c.twins), TARGETS));

test("a row or target that 2 lines read the same is refused and changes nothing", (t) => refusals(t, refused.filter((c) => c.twins), TWINS));

test("delete on a to-do with the words of a target leaves the target and its rows", async (t) => {
  const { read, post } = await goalApi(t);
  await post("/api/drop", { ref: `${LIFT}::Squat` });
  assert.match(read(), /# Targets\n\n- \[ \] Squat\n {2}- \[x\] 275 lb × 8[^#]+# To-dos\n\n\* a loose {3}line\n- \[x\] Squat · done 2026-11-05 · dropped\n/);
});

test("delete on a ticked target by its to-do ref is refused, so its rows keep their target", async (t) => {
  const targets = "- [x] Bench · done 2026-10-01\n  - [x] 285 lb × 8 · done 2026-10-01";
  const { read, post } = await goalApi(t, targets);
  const res = await post("/api/drop", { ref: `${LIFT}::Bench` });
  assert.deepEqual([res.status, read()], [400, note(targets)]);
});
