import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { intakeStatus, intakeStatusMarkdown } from "../src/intake/intake-status.ts";
import { saveLensAnswer } from "../src/intake/lens-answers.ts";
import { lensLines } from "../src/intake/lens-lines.ts";
import { markHardLine } from "../src/intake/look-back.ts";
import { addThread } from "../src/intake/threads.ts";
import { yearlyLookBack, yearlyReady } from "../src/intake/yearly.ts";
import { apiFor, apiBrain, now } from "./api-helpers.ts";
import { BIN } from "./fixture.ts";

const LOGS = {
  now: "## 2026-02-04\n\n- Work takes up everything. · by claude\n\n## 2026-10-04\n\n- The move is on my mind. · by claude",
  values: "## 2026-02-04\n\n- Calm matters. · by claude",
  mindset: "## 2025-02-04\n\n- I only feel useful when I am busy. · by claude",
};

function lensNote(root: string, slug: string, log: string) {
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(join(root, "me", `${slug}.md`), `---\ntype: Lens\ntitle: ${slug}\ndescription: A sample lens.\nlens: ${slug}\nprivacy: headline\n---\n\n# Open threads\n\n# Intake log\n\n${log}\n`);
}

function brain(logs: Record<string, string> = LOGS): string {
  const root = apiBrain();
  Object.entries(logs).forEach(([slug, log]) => lensNote(root, slug, log));
  return root;
}

const idOf = (root: string, slug: string) => lensLines(root, slug)[0].id;
const shown = (root: string, opts = {}) => yearlyLookBack(root, { now, ...opts }).lenses.map((l) => [l.lens, ...l.lines.map((x) => x.text)]);

test("a brain with no lens notes has no yearly look back, and its status says nothing", () => {
  const status = intakeStatus(brain({}));
  assert.equal(status.yearlyLookBack, false);
  assert.doesNotMatch(intakeStatusMarkdown(status), /look back/i);
});

test("the status says a yearly look back is ready once a line passes the table", () => {
  assert.match(intakeStatusMarkdown(intakeStatus(brain())), /A yearly look back is ready/);
  assert.equal(yearlyReady(brain({ values: LOGS.values }), now), false);
});

test("the yearly look back lists old lines lens by lens and leaves out newer ones", () => {
  assert.deepEqual(shown(brain()), [
    ["now", "Work takes up everything."],
    ["mindset", "I only feel useful when I am busy."],
  ]);
});

test("a look-back thread comes first with its old line, and that line shows once", () => {
  const root = brain();
  addThread(root, { question: "Is work still everything?", lens: "now", revisits: idOf(root, "now") });
  addThread(root, { question: "What feels calm?", lens: "now" });
  const found = yearlyLookBack(root, { now });
  assert.deepEqual(found.threads.map((t) => [t.question, t.line?.text]), [["Is work still everything?", "Work takes up everything."]]);
  assert.deepEqual(found.lenses.map((l) => l.lens), ["mindset"]);
});

test("a hard line stays out, unless a thread the owner agreed to brings it", () => {
  const root = brain();
  markHardLine(root, idOf(root, "mindset"));
  assert.deepEqual(shown(root).map(([lens]) => lens), ["now"]);
  addThread(root, { question: "Want to look at that again?", lens: "mindset", revisits: idOf(root, "mindset") });
  assert.equal(yearlyLookBack(root, { now }).threads[0].line?.text, "I only feel useful when I am busy.");
});

test("a line that was looked at leaves the list, and more says what did not fit", () => {
  const root = brain();
  assert.equal(yearlyLookBack(root, { now, limit: 1 }).more, 1);
  saveLensAnswer(root, "now", "Work is calm.", { revisits: idOf(root, "now"), answer: "changed" });
  assert.deepEqual(shown(root), [["mindset", "I only feel useful when I am busy."]]);
});

test("one lens can be asked for, and an unknown one is refused", () => {
  assert.deepEqual(shown(brain(), { lens: "mindset" }).map(([lens]) => lens), ["mindset"]);
  assert.throws(() => yearlyLookBack(brain(), { lens: "nope" }), /unknown lens/);
});

test("GET /api/intake/look-back and the status route give the yearly look back", async (t) => {
  const api = await apiFor(t, brain());
  const list = await api.call("GET", "/api/intake/look-back?limit=1");
  const status = await api.call("GET", "/api/intake/status");
  assert.deepEqual([list.data.lenses[0].lens, list.data.more, status.data.yearlyLookBack], ["now", 1, true]);
});

test("brain intake look-back --json lists threads and lenses", () => {
  const run = spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", BIN, "intake", "look-back", "--json"], { env: { ...process.env, BRAIN_HOME: brain(), BRAIN_TODAY: now }, encoding: "utf8" });
  const found = JSON.parse(run.stdout);
  assert.deepEqual([run.status, found.threads.length, found.lenses.length], [0, 0, 2]);
});
