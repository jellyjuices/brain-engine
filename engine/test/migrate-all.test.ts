import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { capture } from "../src/capture/actions.ts";
import { filesLoggedAfter } from "../src/update/notes-history.ts";
import { BIN, TEST_CONFIG } from "./fixture.ts";
import { makeWorld, type World } from "./update-world.ts";

const TYPES = ".schema/types.yaml";

function migrateAll(w: World): void {
  w.git("add", "-A");
  w.git("commit", "-q", "-m", "the owner's notes");
  const env = { ...process.env, BRAIN_HOME: w.root, BRAIN_CONFIG: TEST_CONFIG };
  const done = spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", BIN, "migrate", "--all", "--write"], { env, encoding: "utf8" });
  assert.equal(done.status, 0, `${done.stdout}\n${done.stderr}`);
}

test("brain migrate --all keeps an Inbox capture that names a person, and a General note that is gone", (t) => {
  const w = makeWorld(t);
  writeFileSync(join(w.root, "people", "ana-reyes.md"), "---\ntype: Person\ntitle: Ana Reyes\ndescription: A friend\n---\n");
  const { path } = capture(w.root, { text: "Ask Ana Reyes about the trip\n\nThe long detail.", priority: "high", from: "areas/health.md" });
  rmSync(join(w.root, "areas", "general.md"), { force: true });
  migrateAll(w);
  assert.equal(w.git("status", "--porcelain"), "");
  assert.match(readFileSync(join(w.root, path), "utf8"), /The long detail\./);
  assert.equal(existsSync(join(w.root, "areas", "general.md")), false);
});

test("brain migrate --all names every file that it changes in the log, so an update can save only those", (t) => {
  const w = makeWorld(t);
  writeFileSync(join(w.root, "goals", "run-far.md"), "---\ntype: Goal\ntitle: Run far\nstatus: later\n---\n\n# Targets\n");
  const types = join(w.root, TYPES);
  writeFileSync(types, readFileSync(types, "utf8").replace(/^goal_status: .*$/m, "goal_status: [active, later, done]"));
  migrateAll(w);
  const changed = [w.git("diff", "--name-only"), w.git("ls-files", "--others", "--exclude-standard")].join("\n").split("\n").filter(Boolean);
  assert.deepEqual(changed.sort(), [...new Set(filesLoggedAfter(w.root, 0))].sort());
  assert.ok(changed.includes("goals/run-far.md"), changed.join());
});

test("brain migrate --all keeps the lens list that the owner made shorter", (t) => {
  const w = makeWorld(t);
  const file = join(w.root, TYPES);
  writeFileSync(file, readFileSync(file, "utf8").replace(/^lenses: .*$/m, "lenses: [now, day]"));
  migrateAll(w);
  assert.equal(w.git("status", "--porcelain"), "");
  assert.match(readFileSync(file, "utf8"), /^lenses: \[now, day\]$/m);
});
