import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { undoLast } from "../src/core/log.ts";
import { endSummary } from "../src/intake/intake-end.ts";
import { redact, saveLensAnswer } from "../src/intake/lens-answers.ts";
import { lensLines } from "../src/intake/lens-lines.ts";
import { markHardLine, skipLookBack } from "../src/intake/look-back.ts";
import { addMonths, isYearlyDue, nextState, stateIn } from "../src/intake/look-back-state.ts";
import { relatedLines } from "../src/intake/related.ts";
import { lookBackTurn } from "../src/intake/session.ts";
import { addThread, listThreads, nextThread } from "../src/intake/threads.ts";
import { readNote } from "../src/core/files.ts";
import { makeBrain } from "./fixture.ts";

const NOW = "2026-11-04";
const OLD = "- I hate managing people. ([raw](../sources/intake/2026-03-04.md)) · work · by claude";

afterEach(() => delete process.env.BRAIN_TODAY);

function lensNote(root: string, slug: string, log: string) {
  mkdirSync(join(root, "me"), { recursive: true });
  const head = `---\ntype: Lens\ntitle: ${slug}\ndescription: A sample lens.\nlens: ${slug}\nprivacy: full\n---\n\n# What we know\n\n# Open threads\n\n# Intake log\n\n`;
  writeFileSync(join(root, "me", `${slug}.md`), head + log + "\n");
}

function brain(log = `## 2026-03-04\n\n${OLD}\n\n## 2026-10-01\n\n- I like calm mornings. · by claude`): string {
  process.env.BRAIN_TODAY = NOW;
  const root = makeBrain();
  lensNote(root, "values", log);
  return root;
}

const read = (root: string, slug = "values") => readFileSync(join(root, "me", `${slug}.md`), "utf8");
const texts = (r: { lines: { text: string }[] }) => r.lines.map((l) => l.text);
const onDay = (day: string) => (process.env.BRAIN_TODAY = day);
const firstId = (root: string, slug = "values") => lensLines(root, slug)[0].id;
const stateOf = (root: string, id: string) => stateIn(readNote(root, "me/values.md").meta, id);

test("an old lens note reads as lines with a day, plain text and no look-back state", () => {
  const root = brain();
  const before = read(root);
  const [first] = lensLines(root, "values");
  assert.deepEqual({ date: first.date, text: first.text }, { date: "2026-03-04", text: "I hate managing people." });
  assert.deepEqual(stateOf(root, first.id), { held: 0, skipped: 0, settled: false, hard: false });
  assert.equal(read(root), before);
});

test("two same lines on one day get two ids, and a new save changes neither", () => {
  const root = brain("## 2026-03-04\n\n- Calm. · by claude\n- Calm. · by claude");
  const before = lensLines(root, "values").map((l) => l.id);
  saveLensAnswer(root, "values", "Calm.");
  assert.equal(new Set(before).size, 2);
  assert.deepEqual(lensLines(root, "values").slice(0, 2).map((l) => l.id), before);
});

test("a save with revisits links the new line and leaves the old line as it was", () => {
  const root = brain();
  const id = firstId(root);
  saveLensAnswer(root, "values", "I liked leading the team.", { revisits: id, answer: "changed" });
  assert.match(read(root), new RegExp(`- I liked leading the team\\. · by claude\\n  - Revisits ${id} · changed`));
  assert.ok(read(root).includes(OLD), "the old line changed");
  assert.deepEqual(stateOf(root, id), { looked: NOW, held: 0, skipped: 0, settled: false, hard: false });
});

test("a plain save adds no look-back state to the note", () => {
  const root = brain();
  saveLensAnswer(root, "values", "Rest matters.");
  assert.match(read(root), /- Rest matters\. · by claude\n$/);
  assert.doesNotMatch(read(root), /look_back|Revisits/);
});

test("one undo takes back a look back with its state", () => {
  const root = brain();
  const before = read(root);
  saveLensAnswer(root, "values", "Still true.", { revisits: firstId(root), answer: "held" });
  undoLast(root);
  assert.equal(read(root), before);
});

test("a look back needs a known line and one answer", () => {
  const root = brain();
  assert.throws(() => saveLensAnswer(root, "values", "New.", { revisits: "values-00000000", answer: "held" }), /No lens line has the id/);
  assert.throws(() => saveLensAnswer(root, "values", "New.", { revisits: firstId(root) }), /held or changed/);
  assert.doesNotMatch(read(root), /- New\./);
});

const settledCases = [
  { name: "held once in now", lens: "now", results: ["held"], settled: false },
  { name: "held twice in now", lens: "now", results: ["held", "held"], settled: true },
  { name: "held once in values", lens: "values", results: ["held"], settled: true },
  { name: "skipped once in values, as if it held", lens: "values", results: ["skipped"], settled: true },
  { name: "skipped twice in people", lens: "people", results: ["skipped", "skipped"], settled: false },
  { name: "held twice, then changed", lens: "people", results: ["held", "held", "changed"], settled: false },
] as const;

for (const row of settledCases) {
  test(`settled: ${row.name}`, () => {
    const start = { held: 0, skipped: 0, settled: false, hard: false };
    const end = row.results.reduce((s, r, i) => nextState(s, row.lens, r, `${2020 + i}-01-01`), start as ReturnType<typeof nextState>);
    assert.equal(end.settled, row.settled);
  });
}

test("two saves about one old line on one day count as one hold", () => {
  const start = { held: 0, skipped: 0, settled: false, hard: false };
  const once = nextState(start, "now", "held", NOW);
  assert.deepEqual(nextState(once, "now", "held", NOW), once);
});

const dueCases = [
  { name: "now after 6 months", lens: "now", date: "2026-05-04", state: {}, due: true },
  { name: "now one day short", lens: "now", date: "2026-05-05", state: {}, due: false },
  { name: "people after 1 year", lens: "people", date: "2025-11-04", state: {}, due: true },
  { name: "people after 6 months", lens: "people", date: "2026-05-04", state: {}, due: false },
  { name: "story after 1 year", lens: "story", date: "2025-11-04", state: {}, due: false },
  { name: "story after 2 years", lens: "story", date: "2024-11-04", state: {}, due: true },
  { name: "people held once, 1 year later", lens: "people", date: "2020-01-01", state: { looked: "2025-11-04", held: 1 }, due: false },
  { name: "people held once, 2 years later", lens: "people", date: "2020-01-01", state: { looked: "2024-11-04", held: 1 }, due: true },
  { name: "now changed 6 months ago, never twice in a year", lens: "now", date: "2020-01-01", state: { looked: "2026-05-04" }, due: false },
  { name: "settled", lens: "now", date: "2010-01-01", state: { looked: "2012-01-01", held: 2, settled: true }, due: false },
  { name: "profile never", lens: "profile", date: "2010-01-01", state: {}, due: false },
];

for (const row of dueCases) {
  test(`yearly table: ${row.name}`, () => {
    const line = { id: "x", lens: row.lens, date: row.date, text: "Sample.", links: [] };
    assert.equal(isYearlyDue(line, { held: 0, skipped: 0, settled: false, hard: false, ...row.state }, NOW), row.due);
  });
}

test("addMonths stays inside the month", () => {
  assert.deepEqual([addMonths("2026-08-31", -6), addMonths("2026-11-04", -12), addMonths("2024-02-29", 12)], ["2026-02-28", "2025-11-04", "2025-02-28"]);
});

test("related returns lines 6 months old or more from the lens, not newer ones", () => {
  const root = brain();
  assert.deepEqual(texts(relatedLines(root, "values", "I liked leading people.", { now: NOW })), ["I hate managing people."]);
});

test("related adds a line from another lens only when it is about the same subject", () => {
  const root = brain();
  writeFileSync(join(root, "people/alex-sample.md"), "---\ntype: Person\ntitle: Alex Sample\ndescription: A sample person.\n---\n\n# Notes\n");
  lensNote(root, "people", "## 2026-01-04\n\n- [Alex](../people/alex-sample.md) drains me. · by claude\n- My choir gives me energy. · by claude");
  const found = relatedLines(root, "values", "Lunch with Alex was lovely.", { now: NOW });
  assert.deepEqual(found.lines.map((l) => [l.text, l.subjects]), [["Alex drains me.", ["Alex Sample"]], ["I hate managing people.", undefined]]);
});

test("related leaves out a line looked at in the last year, unless the owner asks", () => {
  const root = brain();
  skipLookBack(root, firstId(root));
  assert.deepEqual(texts(relatedLines(root, "values", "People again.", { now: "2027-10-01" })), ["I like calm mornings."]);
  assert.deepEqual(texts(relatedLines(root, "values", "People again.", { now: "2027-10-01", asked: true })), ["I hate managing people.", "I like calm mornings."]);
});

test("related marks a settled line, so only a contradiction counts", () => {
  const root = brain();
  saveLensAnswer(root, "values", "Still true.", { revisits: firstId(root), answer: "held" });
  const found = relatedLines(root, "values", "Managing people went well.", { now: "2027-11-04" });
  assert.deepEqual(found.lines.map((l) => [l.text, l.settled]), [["I hate managing people.", true], ["I like calm mornings.", undefined]]);
});

test("related says how many lines did not fit", () => {
  const root = brain("## 2026-03-04\n\n- One. · by claude\n- Two. · by claude\n- Three. · by claude");
  const found = relatedLines(root, "values", "Four.", { now: NOW, limit: 2 });
  assert.deepEqual([found.lines.length, found.more], [2, 1]);
});

test("a hard line never comes back on its own, only on the owner's yes", () => {
  const root = brain();
  markHardLine(root, firstId(root));
  assert.deepEqual(texts(relatedLines(root, "values", "People.", { now: NOW })), []);
  assert.deepEqual(texts(relatedLines(root, "values", "People.", { now: NOW, asked: true })), []);
  assert.deepEqual(texts(relatedLines(root, "values", "People.", { now: NOW, hard: true })), ["I hate managing people."]);
});

test("a line saved as hard stays hard, and so does the line that revisits it", () => {
  const root = brain("## 2026-03-04");
  onDay("2026-03-04");
  saveLensAnswer(root, "values", "The winter I lost my job.", { hard: true });
  onDay(NOW);
  saveLensAnswer(root, "values", "That winter is far away now.", { revisits: firstId(root), answer: "changed" });
  assert.deepEqual(texts(relatedLines(root, "values", "Winter.", { now: "2028-11-04" })), []);
});

test("an old line with self-harm words is hard with no mark", () => {
  const root = brain("## 2026-03-04\n\n- I felt suicidal that year. · by claude");
  assert.deepEqual(texts(relatedLines(root, "values", "A better year.", { now: NOW })), []);
});

test("a lens set to skip gives no old lines", () => {
  const root = brain();
  writeFileSync(join(root, "me/values.md"), read(root).replace("privacy: full", "privacy: skip"));
  assert.deepEqual(texts(relatedLines(root, "values", "People.", { now: NOW })), []);
});

test("one look back per session, then none in the next one, then free again", () => {
  const root = brain();
  const turns = [lookBackTurn(root).ok];
  saveLensAnswer(root, "values", "Still true.", { revisits: firstId(root), answer: "held" });
  turns.push(lookBackTurn(root).ok);
  onDay("2026-11-11");
  turns.push(lookBackTurn(root).ok);
  saveLensAnswer(root, "values", "A new day.");
  onDay("2026-11-18");
  turns.push(lookBackTurn(root).ok);
  assert.deepEqual(turns, [true, false, false, true]);
});

test("ending a session twice, or a day with no intake, does not free the next look back", () => {
  const root = brain();
  skipLookBack(root, firstId(root));
  endSummary(root);
  endSummary(root);
  assert.deepEqual(lookBackTurn(root), { ok: false, why: "The last session had a look back." });
  assert.equal(lookBackTurn(root, "2026-12-04").ok, false);
});

test("the owner asking lifts the session limit in related", () => {
  const root = brain();
  skipLookBack(root, firstId(root));
  assert.equal(relatedLines(root, "values", "People.", { now: NOW }).lookBack.ok, false);
  assert.equal(relatedLines(root, "values", "People.", { now: NOW, asked: true }).lookBack.ok, true);
});

test("a session file from before look backs reads as free", () => {
  const root = brain();
  writeFileSync(join(root, ".reports/intake-session.json"), JSON.stringify({ date: NOW, asked: ["sam"], offered: [], changes: [] }));
  assert.equal(lookBackTurn(root).ok, true);
});

test("a look-back thread keeps its line, waits its turn and closes with the answer", () => {
  const root = brain();
  const id = firstId(root);
  addThread(root, { question: "Do people still drain you?", lens: "values", revisits: id });
  assert.equal(nextThread(root)?.revisits, id);
  skipLookBack(root, lensLines(root, "values")[1].id);
  assert.equal(nextThread(root), undefined);
  saveLensAnswer(root, "values", "Less now.", { revisits: id, answer: "changed" });
  assert.deepEqual(listThreads(root).map((t) => [t.status, t.revisits]), [["talked", id]]);
});

test("a skipped look back moves its thread to later", () => {
  const root = brain();
  addThread(root, { question: "Do people still drain you?", lens: "values", revisits: firstId(root) });
  skipLookBack(root, firstId(root));
  assert.deepEqual(listThreads(root).map((t) => t.status), ["parked"]);
});

test("a thread with an unknown line is refused, and a plain thread reads as before", () => {
  const root = brain();
  assert.throws(() => addThread(root, { question: "Why?", lens: "values", revisits: "values-00000000" }), /No lens line/);
  addThread(root, { question: "What feels calm?", lens: "values" });
  assert.match(read(root), /- \[ \] What feels calm\? · 2026-11-04 · by claude\n/);
});

test("redact takes a line and its look-back link together", () => {
  const root = brain();
  saveLensAnswer(root, "values", "I liked leading.", { revisits: firstId(root), answer: "changed" });
  redact(root, "liked leading");
  assert.doesNotMatch(read(root), /liked leading|Revisits/);
});
