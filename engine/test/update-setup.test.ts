import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync,writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";

const SOURCE = join(REPO, "..");
const PARTS = ["engine", "ops", "starter", "package.json"];
const KEY = "BRAIN_UPDATES_FROM=";

type Sandbox = { engine: string; brain: string; env: NodeJS.ProcessEnv };

function sandbox(): Sandbox {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "brain-setup-updates-")));
  const [engine, brain, home] = ["my engine", "my brain", "home"].map((name) => join(root, name));
  PARTS.forEach((part) => cpSync(join(SOURCE, part), join(engine, part), { recursive: true }));
  cpSync(join(SOURCE, "node_modules", "yaml"), join(engine, "node_modules", "yaml"), { recursive: true });
  cpSync(join(SOURCE, "node_modules", "picocolors"), join(engine, "node_modules", "picocolors"), { recursive: true });
  mkdirSync(home);
  const env: NodeJS.ProcessEnv = { ...process.env, HOME: home, NODE: process.execPath, npm_config_prefix: join(root, "npm") };
  ["BRAIN_HOME", "BRAIN_CONFIG", "BRAIN_ENGINE", "GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"].forEach((key) => delete env[key]);
  return { engine, brain, env };
}

function checkout(remote: string): Sandbox {
  const s = sandbox();
  const git = (...args: string[]) => assert.equal(spawnSync("git", args, { cwd: s.engine, env: s.env }).status, 0);
  git("init", "-q");
  git("remote", "add", "origin", remote);
  return s;
}

function releaseCopy(): Sandbox {
  const s = sandbox();
  writeFileSync(join(s.engine, "release.json"), JSON.stringify({ version: "0.1.0", repo: "example-owner/from-release" }));
  return s;
}

function setup(s: Sandbox, ...extra: string[]): string {
  const run = spawnSync("bash", [join(s.engine, "ops", "setup.sh"), "--brain", s.brain, "--no-jobs", "--no-install", ...extra], { env: s.env, input: "", encoding: "utf8" });
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  return run.stdout;
}

const envFile = (s: Sandbox) => join(s.brain, ".config", "env");
const envText = (s: Sandbox) => (existsSync(envFile(s)) ? readFileSync(envFile(s), "utf8") : "");

const REMOTES = {
  "an https remote": "https://github.com/example-owner/example-repo.git",
  "an ssh remote": "git@github.com:example-owner/example-repo.git",
  "a remote with a trailing slash": "https://github.com/example-owner/example-repo/",
};

Object.entries(REMOTES).forEach(([name, remote]) => {
  test(`setup reads the update address from ${name}, and a second run changes nothing`, () => {
    const s = checkout(remote);
    setup(s);
    assert.equal(envText(s), `${KEY}example-owner/example-repo\n`);
    assert.match(setup(s), /Update address is already set/);
    assert.equal(envText(s), `${KEY}example-owner/example-repo\n`);
  });
});

test("setup reads the update address from release.json when there is no checkout", () => {
  const s = releaseCopy();
  setup(s);
  assert.equal(envText(s), `${KEY}example-owner/from-release\n`);
});

test("setup keeps the address the owner set, and an empty one stays empty", () => {
  const s = releaseCopy();
  mkdirSync(join(s.brain, ".config"), { recursive: true });
  writeFileSync(envFile(s), `${KEY}my/fork\n`);
  setup(s);
  assert.equal(envText(s), `${KEY}my/fork\n`);
  writeFileSync(envFile(s), `${KEY}\n`);
  setup(s);
  assert.equal(envText(s), `${KEY}\n`);
});

test("setup adds the address below other keys, also with no last line break", () => {
  const s = releaseCopy();
  mkdirSync(join(s.brain, ".config"), { recursive: true });
  writeFileSync(envFile(s), "OTHER_KEY=keep");
  setup(s);
  assert.equal(envText(s), `OTHER_KEY=keep\n${KEY}example-owner/from-release\n`);
});

function withJobs(s: Sandbox): { out: string; jobs: string } {
  const bin = join(s.engine, "..", "fake bin");
  mkdirSync(bin);
  const fakes = { plutil: "exit 0", open: "exit 0", defaults: "exit 1", launchctl: '[ "$1" != print ]', npm: "exit 0" };
  Object.entries(fakes).forEach(([name, body]) => writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`, { mode: 0o755 }));
  const env = { ...s.env, PATH: `${bin}:${s.env.PATH}` };
  const run = spawnSync("bash", [join(s.engine, "ops", "setup.sh"), "--brain", s.brain, "--no-install"], { env, input: "", encoding: "utf8" });
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  return { out: run.stdout, jobs: join(s.env.HOME!, "Library", "LaunchAgents") };
}

test("a release install gets the update job, which runs through current and never on its own", () => {
  const s = releaseCopy();
  const folder = join(s.engine, "releases", "0.1.0");
  mkdirSync(folder, { recursive: true });
  [...PARTS, "node_modules", "release.json"].forEach((part) => renameSync(join(s.engine, part), join(folder, part)));

  const { jobs } = withJobs({ ...s, engine: folder });

  const plist = readFileSync(join(jobs, "com.brain.update.plist"), "utf8");
  assert.ok(plist.includes(`<string>${s.engine}/current/engine/bin/brain.ts</string>\n    <string>update</string>`));
  assert.ok(plist.includes(`<key>BRAIN_HOME</key><string>${s.brain}</string>`));
  assert.doesNotMatch(plist, /RunAtLoad|KeepAlive|StartInterval|StartCalendarInterval|<string>[^<]*__/);
});

test("a git checkout gets its other jobs and no update job", () => {
  const { jobs } = withJobs(checkout(REMOTES["an https remote"]));

  assert.deepEqual(readdirSync(jobs).sort(), ["com.brain.daily.plist", "com.brain.serve.plist"]);
});

test("setup writes no address for another git host or in a dry run", () => {
  const other = checkout("https://git.example.com/example-owner/example-repo.git");
  assert.match(setup(other), /No update address found/);
  assert.equal(envText(other), "");
  const dry = releaseCopy();
  assert.match(setup(dry, "--dry-run"), /would: check for updates from example-owner\/from-release/);
  assert.equal(existsSync(dry.brain), false);
});
