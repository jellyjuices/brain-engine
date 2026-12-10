import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { readSettings, setTrack } from "../src/intake/lenses.ts";
import { intakeStatus, intakeStatusMarkdown } from "../src/intake/intake-status.ts";
import { BIN, makeBrain } from "./fixture.ts";

const BASE = 'called: ""\npronouns: ""\nown_words: []\nstop_word: pause\n';

function fixture(extra = "stages_done: {}\n"): string {
  const root = makeBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(join(root, "me", "settings.yaml"), BASE + extra);
  return root;
}

const run = (root: string, ...args: string[]) =>
  spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", BIN, ...args], {
    env: { ...process.env, BRAIN_HOME: root },
    encoding: "utf8",
  });

test("a settings file with no track is on the self track", () => {
  const root = fixture();
  assert.equal(intakeStatus(root).track, "self");
});

test("setTrack work saves the track and keeps the stages already done", () => {
  const root = fixture("stages_done:\n  now: 2026-11-04\n");
  setTrack(root, "work");
  const meta = readSettings(root);
  assert.deepEqual({ track: meta.track, stages_done: meta.stages_done }, { track: "work", stages_done: { now: "2026-11-04" } });
});

test("setTrack with an unknown track throws and names it", () => {
  const root = fixture();
  assert.throws(() => setTrack(root, "both"), /unknown track both/);
});

test("tracks_done in settings shows in the status as a list of tracks", () => {
  const root = fixture("stages_done: {}\ntracks_done:\n  self: 2026-11-04\n");
  assert.deepEqual(intakeStatus(root).tracksDone, ["self"]);
});

test("the status markdown shows the track line", () => {
  const root = fixture();
  assert.match(intakeStatusMarkdown(intakeStatus(root)), /\*\*Track:\*\* self/);
});

test("brain intake track work exits 0 and the status json shows work", () => {
  const root = fixture();
  const set = run(root, "intake", "track", "work");
  const status = run(root, "intake", "status", "--json");
  assert.deepEqual({ code: set.status, track: JSON.parse(status.stdout).track }, { code: 0, track: "work" });
});

test("brain intake track with no value exits 1 with the usage line", () => {
  const root = fixture();
  const r = run(root, "intake", "track");
  assert.deepEqual({ code: r.status, usage: /brain intake track work\|self/.test(r.stderr + r.stdout) }, { code: 1, usage: true });
});
