import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { migrateSettings } from "../migrations/2026-12-23-settings.ts";
import { readLog, undoLast } from "../src/core/log.ts";
import { markStageDone, setTrack } from "../src/intake/lenses.ts";
import { OLD_SETTINGS_PATH, readSettings, SETTINGS_PATH } from "../src/intake/settings.ts";
import { runUpdate } from "../src/update/update.ts";
import { makeBrain } from "./fixture.ts";
import { NEW, ok } from "./update-fake.ts";
import { makeWorld } from "./update-world.ts";

const OLD = '# Intake settings.\ncalled: Sam\nstop_word: pause\nmy_own_key: [a, b]\nstages_done:\n  setup: 2026-11-01\n';
const META = { called: "Sam", stop_word: "pause", my_own_key: ["a", "b"], stages_done: { setup: "2026-11-01" } };

function oldBrain(settings = OLD): string {
  const root = makeBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(join(root, OLD_SETTINGS_PATH), settings);
  writeFileSync(join(root, ".gitignore"), ".brain/*\n!.brain/*.md\n");
  return root;
}

const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");
const has = (root: string, path: string) => existsSync(join(root, path));

function writeNew(root: string, text: string): void {
  mkdirSync(join(root, ".brain"), { recursive: true });
  writeFileSync(join(root, SETTINGS_PATH), text);
}

test("an old brain is read from the old file, and a change goes only to the new one", () => {
  const root = oldBrain();
  assert.deepEqual(readSettings(root), META);
  setTrack(root, "work");
  assert.deepEqual(JSON.parse(read(root, SETTINGS_PATH)), { ...META, track: "work" });
  assert.equal(read(root, OLD_SETTINGS_PATH), OLD);
  assert.equal(readSettings(root).track, "work");
});

test("a new brain has no settings file, and the migration adds none", () => {
  const root = makeBrain();
  assert.deepEqual(readSettings(root), {});
  assert.deepEqual(migrateSettings(root, { write: true }), { changes: [], kept: [], wrote: false });
  assert.equal(has(root, SETTINGS_PATH), false);
  markStageDone(root, "0");
  assert.ok(has(root, SETTINGS_PATH));
  assert.equal(has(root, OLD_SETTINGS_PATH), false);
});

test("the migration moves every key, keeps the file in git, is safe to run twice and undoes", () => {
  const root = oldBrain();
  assert.equal(migrateSettings(root).wrote, false);
  assert.equal(has(root, SETTINGS_PATH), false);
  assert.equal(migrateSettings(root, { write: true }).wrote, true);
  assert.deepEqual(JSON.parse(read(root, SETTINGS_PATH)), META);
  assert.equal(has(root, OLD_SETTINGS_PATH), false);
  assert.equal(read(root, ".gitignore"), ".brain/*\n!.brain/*.md\n!.brain/settings.json\n!.brain/never-subjects.txt\n");
  const entries = readLog(root).length;
  assert.deepEqual(migrateSettings(root, { write: true }), { changes: [], kept: [], wrote: false });
  assert.equal(readLog(root).length, entries);
  undoLast(root);
  assert.equal(read(root, OLD_SETTINGS_PATH), OLD);
  assert.equal(has(root, SETTINGS_PATH), false);
  assert.equal(read(root, ".gitignore"), ".brain/*\n!.brain/*.md\n");
});

test("with both files, the new one wins, gets what only the old one has, and the old one goes", () => {
  const root = oldBrain();
  writeNew(root, '{ "called": "Alex" }\n');
  migrateSettings(root, { write: true });
  assert.deepEqual(readSettings(root), { ...META, called: "Alex" });
  assert.equal(has(root, OLD_SETTINGS_PATH), false);
});

test("the intake guide of an old brain names the new file, and the owner's own lines stay", () => {
  const root = oldBrain();
  const guide = ".claude/skills/intake/SKILL.md";
  mkdirSync(join(root, ".claude/skills/intake"), { recursive: true });
  writeFileSync(join(root, guide), "My own line.\nRead `me/settings.yaml` first.\n");
  migrateSettings(root, { write: true });
  assert.equal(read(root, guide), "My own line.\nRead `.brain/settings.json` first.\n");
});

test("a broken JSON file gives a plain error, and nothing overwrites it or the old file", () => {
  const root = oldBrain();
  writeNew(root, "{ nope");
  assert.throws(() => readSettings(root), /^Error: \.brain\/settings\.json is not valid JSON\. Fix it by hand/);
  assert.throws(() => setTrack(root, "work"), /not valid JSON/);
  const done = migrateSettings(root, { write: true });
  assert.deepEqual(done.kept.map((k) => k.path), [OLD_SETTINGS_PATH]);
  assert.equal(read(root, SETTINGS_PATH), "{ nope");
  assert.equal(read(root, OLD_SETTINGS_PATH), OLD);
});

test("an old file that cannot be read stays where it is", () => {
  const root = oldBrain("called: [\n");
  const done = migrateSettings(root, { write: true });
  assert.deepEqual(done.kept.map((k) => k.path), [OLD_SETTINGS_PATH]);
  assert.equal(read(root, OLD_SETTINGS_PATH), "called: [\n");
  assert.equal(has(root, SETTINGS_PATH), false);
});

test("a roll back of an update gives the old version its settings file again", async (t) => {
  const w = makeWorld(t);
  mkdirSync(join(w.root, "me"), { recursive: true });
  writeFileSync(join(w.root, OLD_SETTINGS_PATH), OLD);
  writeFileSync(join(w.root, ".gitignore"), ".brain/*\n");
  let saved = "";
  w.fake.answers.node = () => {
    migrateSettings(w.root, { write: true });
    saved = read(w.root, SETTINGS_PATH);
    return ok();
  };
  w.broken.add(NEW);
  assert.equal((await runUpdate(w.root, NEW, w.opts)).state, "failed");
  assert.deepEqual(JSON.parse(saved), META);
  assert.equal(read(w.root, OLD_SETTINGS_PATH), OLD);
  assert.equal(has(w.root, SETTINGS_PATH), false);
  assert.equal(read(w.root, ".gitignore"), ".brain/*\n");
});
