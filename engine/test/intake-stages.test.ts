import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { findStage, markStageDone, readSettings, setTrack, stagesDone } from "../src/intake/lenses.ts";
import { intakeStatus, intakeStatusMarkdown } from "../src/intake/intake-status.ts";
import { saveLensAnswer } from "../src/intake/lens-answers.ts";
import { readNote } from "../src/core/files.ts";
import { apiFor } from "./api-helpers.ts";
import { makeBrain } from "./fixture.ts";

function fixture(settings = "stages_done: {}\n"): string {
  const root = makeBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(join(root, "me", "settings.yaml"), `called: ""\nstop_word: pause\n${settings}`);
  return root;
}

const finds = [
  { q: "w3", key: "work-day", why: "a lower case w3 finds the work day stage" },
  { q: "work-day", key: "work-day", why: "work-day finds the work stage by key" },
  { q: "3", key: "day", why: "a bare number still finds the self stage" },
  { q: "values", key: "values", why: "a lens name still finds the self stage" },
];

for (const c of finds) test(c.why, () => assert.equal(findStage(c.q)?.key, c.key));


test("the work track after setup starts with the work dump", () => {
  const root = fixture("track: work\nstages_done:\n  setup: 2026-01-01\n");
  assert.equal(intakeStatus(root).next?.key, "work-dump");
});

test("with no track the next stage after setup is the brain dump", () => {
  const root = fixture("stages_done:\n  setup: 2026-01-01\n");
  assert.equal(intakeStatus(root).next?.key, "dump");
});

test("the work track with nothing done starts with the shared setup", () => {
  const root = fixture("track: work\nstages_done: {}\n");
  assert.equal(intakeStatus(root).next?.key, "setup");
});

test("a work stage done is saved under its key and counts on the work track only", () => {
  const root = fixture();
  markStageDone(root, "W3");
  assert.ok(stagesDone(readSettings(root))["work-day"]);
  const { stages, other } = intakeStatus(root);
  assert.deepEqual([stages.length, stages.filter((x) => x.state === "done").length, other], [13, 0, { track: "work", done: 1, total: 11 }]);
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
  assert.match(md, /\*\*Track:\*\* work/);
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

test("saveLensAnswer for mindset creates me/mindset.md with stage 11 and headline privacy", () => {
  const n = saveLensAnswer(fixture(), "mindset", "I am slow → I am careful");
  assert.deepEqual([n.path, n.meta.stage, n.meta.privacy, findStage("11")?.key, findStage("12")?.key], ["me/mindset.md", 11, "headline", "mindset", "synthesis"]);
});

test("an old settings file with synthesis done still shows mindset as not started", () => {
  const root = fixture('stages_done: { synthesis: "2026-01-04" }\n');
  const states = intakeStatus(root).stages.filter((x) => ["mindset", "synthesis"].includes(x.key)).map((x) => [x.key, x.state]);
  assert.deepEqual(states, [["mindset", "not started"], ["synthesis", "done"]]);
});

test("a settings file with no track is on the self track", () => {
  assert.equal(intakeStatus(fixture()).track, "self");
});

test("setTrack work saves the track and keeps the stages already done, and an unknown track is refused", () => {
  const root = fixture("stages_done:\n  now: 2026-11-04\n");
  setTrack(root, "work");
  const meta = readSettings(root);
  assert.deepEqual({ track: meta.track, stages_done: meta.stages_done }, { track: "work", stages_done: { now: "2026-11-04" } });
  assert.throws(() => setTrack(root, "both"), /unknown track both/);
});

test("tracks_done in settings shows in the status as a list of tracks", () => {
  const root = fixture("stages_done: {}\ntracks_done:\n  self: 2026-11-04\n");
  assert.deepEqual(intakeStatus(root).tracksDone, ["self"]);
});

test("the status route reads the track of the brain, so the work dump comes after setup", async (t) => {
  const root = fixture("track: work\nstages_done:\n  setup: 2026-11-01\n");
  const res = await (await apiFor(t, root)).call("GET", "/api/intake/status");
  assert.deepEqual([res.status, res.data.track, res.data.next.key], [200, "work", "work-dump"]);
});
