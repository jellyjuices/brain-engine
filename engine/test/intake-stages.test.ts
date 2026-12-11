import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { findStage, markStageDone, readSettings, stagesDone } from "../src/intake/lenses.ts";
import { intakeStatus, intakeStatusMarkdown } from "../src/intake/intake-status.ts";
import { saveLensAnswer } from "../src/intake/lens-answers.ts";
import { readNote } from "../src/core/files.ts";
import { makeBrain } from "./fixture.ts";

function fixture(settings = "stages_done: {}\n"): string {
  const root = makeBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(join(root, "me", "settings.yaml"), `called: ""\nstop_word: pause\n${settings}`);
  return root;
}

const finds = [
  { q: "W3", key: "work-day", why: "W3 finds the work day stage" },
  { q: "w3", key: "work-day", why: "a lower case w3 finds the work day stage" },
  { q: "work-day", key: "work-day", why: "work-day finds the work stage by key" },
  { q: "3", key: "day", why: "a bare number still finds the self stage" },
  { q: "values", key: "values", why: "a lens name still finds the self stage" },
];

for (const c of finds) test(c.why, () => assert.equal(findStage(c.q)?.key, c.key));

test("work-day is work stage 3", () => {
  assert.equal(findStage("work-day")?.n, 3);
});

test("the work track after setup starts with the work dump", () => {
  const root = fixture("track: work\nstages_done:\n  setup: 2026-01-01\n");
  assert.equal(intakeStatus(root).next?.key, "work-dump");
});

test("with no track the next stage after setup is the brain dump", () => {
  const root = fixture("stages_done:\n  setup: 2026-01-01\n");
  assert.equal(intakeStatus(root).next?.key, "dump");
});

test("the self track lists stage 0 and the 12 self stages only", () => {
  const root = fixture();
  assert.equal(intakeStatus(root).stages.length, 13);
});

test("the work track with nothing done starts with the shared setup", () => {
  const root = fixture("track: work\nstages_done: {}\n");
  assert.equal(intakeStatus(root).next?.key, "setup");
});

test("markStageDone W3 saves work-day in stages_done", () => {
  const root = fixture();
  markStageDone(root, "W3");
  assert.ok(stagesDone(readSettings(root))["work-day"]);
});

test("a work stage done does not count on the self track", () => {
  const root = fixture("track: work\nstages_done: {}\n");
  markStageDone(root, "W3");
  assert.deepEqual(intakeStatus(root).other, { track: "self", done: 0, total: 12 });
});

test("the other track counts its own stages done", () => {
  const root = fixture();
  markStageDone(root, "W3");
  assert.deepEqual(intakeStatus(root).other, { track: "work", done: 1, total: 11 });
});

test("an unknown stage names the work range in the error", () => {
  const root = fixture();
  assert.throws(() => markStageDone(root, "W99"), /Use a number 0 to 12, W1 to W11, a stage name or a lens\./);
});

test("the markdown shows a work stage as W3", () => {
  const root = fixture("track: work\nstages_done:\n  setup: 2026-01-01\n  work-dump: 2026-01-01\n  work-map: 2026-01-01\n");
  const md = intakeStatusMarkdown(intakeStatus(root));
  assert.match(md, /\| W3 \| Work day \|/);
  assert.match(md, /\*\*Next:\*\* stage W3, Work day/);
});

test("the markdown names the other track and its count", () => {
  const root = fixture("track: work\nstages_done:\n  day: 2026-01-01\n  now: 2026-01-01\n");
  assert.match(intakeStatusMarkdown(intakeStatus(root)), /\*\*Other track:\*\* self, 2 of 12 stages done/);
});

test("a day answer still sets the lens stage to 3", () => {
  const root = fixture();
  saveLensAnswer(root, "day", "Mornings are slow.");
  assert.equal(readNote(root, "me/day.md").meta.stage, 3);
});
