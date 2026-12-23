import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";
import { engineSource, stableEngine } from "../src/core/engine.ts";

const ROOT = join(REPO, "..");

function release(version = "0.1.0") {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "brain release-")));
  const base = join(root, "brain engine");
  const dir = join(base, "releases", version);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "release.json"), JSON.stringify({ version, repo: "someone/their-fork" }));
  return { root, base, dir };
}

test("a folder with release.json and no git is a release", () => {
  const { dir } = release();
  assert.equal(engineSource(dir), "release");
  mkdirSync(join(dir, ".git"));
  assert.equal(engineSource(dir), "git");
  assert.equal(engineSource(ROOT), "git");
});

test("the stable path of a release is current", () => {
  const { base, dir } = release();
  assert.equal(stableEngine(dir), dir);
  symlinkSync("releases/0.1.0", join(base, "current"));
  assert.equal(stableEngine(dir), join(base, "current"));
  assert.equal(stableEngine(ROOT), ROOT);
});

const FAKES: Record<string, string> = {
  launchctl: `case "$1" in print) exit 1 ;; esac\nexit 0`,
  plutil: `exit 0`,
  defaults: `printf '%s' "$FAKE_SWIFTBAR"`,
  open: `exit 0`,
};

function sandbox() {
  const made = release();
  for (const part of ["ops", "starter", "engine/bin", "engine/src", "engine/shared", "engine/migrations", "package.json"])
    cpSync(join(ROOT, part), join(made.dir, part), { recursive: true });
  symlinkSync(realpathSync(join(ROOT, "node_modules")), join(made.dir, "node_modules"));
  const home = join(made.root, "home");
  const bin = join(made.root, "bin");
  const swiftbar = join(made.root, "swift bar");
  for (const d of [home, bin, swiftbar]) mkdirSync(d);
  for (const [name, body] of Object.entries(FAKES)) writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  const env: NodeJS.ProcessEnv = { HOME: home, BRAIN_CONFIG: join(made.root, "config"), NODE: process.execPath, PATH: `${bin}:/usr/bin:/bin`, FAKE_SWIFTBAR: swiftbar };
  return { ...made, home, swiftbar, env, brain: join(made.root, "my brain") };
}

test("setup from a release points every path at current, and a second run keeps them", () => {
  const s = sandbox();
  const current = join(s.base, "current");
  const run = (script: string) => {
    const done = spawnSync("bash", [script, "--brain", s.brain, "--no-install", "--no-keys"], { env: s.env, input: "", encoding: "utf8" });
    assert.equal(done.status, 0, `${done.stdout}\n${done.stderr}`);
  };
  const pointer = () => readFileSync(join(s.env.BRAIN_CONFIG!, "env"), "utf8");
  run(join(s.dir, "ops", "setup.sh"));
  const first = pointer();
  run(join(current, "ops", "setup.sh"));

  assert.equal(pointer(), first);
  assert.equal(first.match(/^BRAIN_UPDATES_FROM=.*$/gm)?.join(), "BRAIN_UPDATES_FROM=someone/their-fork");
  assert.equal(readlinkSync(join(s.base, "current")), "releases/0.1.0");
  assert.ok(first.includes(`BRAIN_ENGINE=${current.replaceAll(" ", "\\ ")}\n`), first);
  assert.equal(readlinkSync(join(s.home, ".local", "bin", "brain")), join(current, "engine", "bin", "brain.ts"));
  assert.equal(readlinkSync(join(s.swiftbar, "brain.5m.sh")), join(current, "ops", "swiftbar", "brain.5m.sh"));
  for (const job of ["daily", "serve", "update"]) {
    const plist = readFileSync(join(s.home, "Library", "LaunchAgents", `com.brain.${job}.plist`), "utf8");
    assert.ok(plist.includes(`${current}/`), plist);
    assert.ok(!plist.includes("releases"), plist);
  }
});
