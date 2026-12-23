import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { intakeStatus, intakeStatusMarkdown } from "../src/intake/intake-status.ts";
import { lineId } from "../src/intake/look-back.ts";
import { lookBackList, WAIT_DAYS, yearlyLines } from "../src/intake/look-back-yearly.ts";
import { addThread } from "../src/intake/threads.ts";
import { makeBrain } from "./fixture.ts";

afterEach(() => delete process.env.BRAIN_TODAY);

function lensNote(root: string, slug: string, blocks: Record<string, string[]>) {
  mkdirSync(join(root, "me"), { recursive: true });
  const log = Object.entries(blocks).flatMap(([date, lines]) => [
    `## ${date}`,
    "",
    ...lines.map((l) => `- ${l}`),
    "",
  ]);
  writeFileSync(
    join(root, "me", `${slug}.md`),
    ["---", "type: Lens", `title: ${slug}`, "---", "", "# Intake log", "", ...log, "# Open threads", ""].join("\n"),
  );
}

function state(root: string, lines: Record<string, object>) {
  mkdirSync(join(root, ".brain"), { recursive: true });
  writeFileSync(join(root, ".brain", "look-back.json"), JSON.stringify({ lines, sessions: [] }));
}

const texts = (root: string) => yearlyLines(root).map((l) => l.text);

test("a now line past 182 days is ready", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "now", { "2026-04-01": ["Busy"] });
  assert.deepEqual(texts(root), ["Busy"]);
});

test("a values line at the same age is not ready", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "values", { "2026-04-01": ["Family"] });
  assert.deepEqual(texts(root), []);
});

test("a line that held once waits from its look date", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "people", { "2025-10-01": ["Sam"] });
  state(root, { [lineId("- Sam")]: { looked: "2026-06-01", held: 1, settled: false } });
  assert.deepEqual(texts(root), []);
});

test("a settled line is never ready", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "now", { "2020-01-01": ["Old"] });
  state(root, { [lineId("- Old")]: { looked: "2020-02-01", held: 2, settled: true } });
  assert.deepEqual(texts(root), []);
});

test("a hard line is never ready", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "now", { "2020-01-01": ["Loss · hard"] });
  assert.deepEqual(texts(root), []);
});

test("a values line that held once counts as settled", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "values", { "2020-01-01": ["Family"] });
  state(root, { [lineId("- Family")]: { looked: "2020-02-01", held: 1, settled: false } });
  assert.deepEqual(texts(root), []);
});

test("profile has no wait time", () => {
  assert.equal("profile" in WAIT_DAYS, false);
});

test("a profile line is never ready", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "profile", { "2020-01-01": ["Name"] });
  assert.deepEqual(texts(root), []);
});

test("status says a yearly look back is ready when a line is ready", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "now", { "2026-04-01": ["Busy"] });
  const st = intakeStatus(root);
  assert.equal(st.yearlyReady, true);
  assert.match(intakeStatusMarkdown(st), /A yearly look back is ready\./);
});

test("status has no yearly line on a new brain", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  const st = intakeStatus(root);
  assert.equal(st.yearlyReady, false);
  assert.doesNotMatch(intakeStatusMarkdown(st), /yearly/);
});

test("the list holds a thread with revisits and not one without", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  addThread(root, { question: "Still true?", lens: "values", revisits: "a1b2c3d4" });
  addThread(root, { question: "Plain one", lens: "values" });
  assert.deepEqual(lookBackList(root).threads.map((t) => t.question), ["Still true?"]);
});
