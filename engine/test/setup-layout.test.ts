import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";
import { envFileValue } from "../src/core/home.ts";
import { pointCurrent } from "../src/core/engine-layout.ts";

const SOURCE = join(REPO, "..");
const PARTS = ["engine/bin", "engine/src", "engine/shared", "engine/migrations", "ops", "starter", "package.json"];
const JOBS = ["com.brain.daily.plist", "com.brain.serve.plist"];

type Sandbox = { engine: string; home: string; config: string; brain: string; bar: string; env: NodeJS.ProcessEnv };

function sandbox(): Sandbox {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "brain-setup-layout-")));
  const [engine, home, config, brain, bar, bin] = ["my engine", "home", "config", "my brain", "bar", "bin"].map((name) => join(root, name));
  [engine, home, bar, bin].forEach((dir) => mkdirSync(dir));
  const fakes = { plutil: "exit 0", open: "exit 0", npm: "exit 0", launchctl: '[ "$1" != print ]', defaults: `echo '${bar}'` };
  Object.entries(fakes).forEach(([name, body]) => writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`, { mode: 0o755 }));
  const env: NodeJS.ProcessEnv = { ...process.env, HOME: home, BRAIN_CONFIG: config, NODE: process.execPath, PATH: `${bin}:${process.env.PATH}` };
  delete env.BRAIN_HOME;
  delete env.BRAIN_ENGINE;
  return { engine, home, config, brain, bar, env };
}

function copyEngine(to: string): void {
  PARTS.forEach((part) => cpSync(join(SOURCE, part), join(to, part), { recursive: true }));
  symlinkSync(join(SOURCE, "node_modules"), join(to, "node_modules"));
}

function release(s: Sandbox, version: string): string {
  const folder = join(s.engine, "releases", version);
  copyEngine(folder);
  return folder;
}

function setup(s: Sandbox, folder: string, ...extra: string[]) {
  const run = spawnSync("bash", [join(folder, "ops", "setup.sh"), "--brain", s.brain, "--no-install", ...extra], { env: s.env, input: "", encoding: "utf8" });
  return { status: run.status, out: `${run.stdout}\n${run.stderr}` };
}

const plist = (s: Sandbox, name: string) => readFileSync(join(s.home, "Library", "LaunchAgents", name), "utf8");

const written = (s: Sandbox) => ({
  engine: envFileValue(join(s.config, "env"), "BRAIN_ENGINE"),
  command: readlinkSync(join(s.home, ".local", "bin", "brain")),
  bar: readlinkSync(join(s.bar, "brain.5m.sh")),
  jobs: JOBS.map((name) => plist(s, name)),
});

function assertUses(s: Sandbox, path: string): void {
  const now = written(s);
  assert.equal(now.engine, path);
  assert.equal(now.command, join(path, "engine", "bin", "brain.ts"));
  assert.equal(now.bar, join(path, "ops", "swiftbar", "brain.5m.sh"));
  assert.ok(now.jobs[0].includes(`<string>${path}/ops/daily.sh</string>`));
  assert.ok(now.jobs[0].includes(`<key>BRAIN_ENGINE</key><string>${path}</string>`));
  assert.ok(now.jobs[1].includes(`<string>${path}/engine/bin/brain.ts</string>`));
  assert.ok(now.jobs[1].includes(`<string>${realpathSync(process.execPath)}</string>`));
}

test("a git checkout keeps its own path in every job, and a second run changes nothing", () => {
  const s = sandbox();
  copyEngine(s.engine);
  mkdirSync(join(s.engine, ".git"));
  const first = setup(s, s.engine);
  assert.equal(first.status, 0, first.out);
  assertUses(s, s.engine);
  const before = written(s);
  assert.equal(setup(s, s.engine).status, 0);
  assert.deepEqual(written(s), before);
  assert.deepEqual([existsSync(join(s.engine, "current")), existsSync(join(s.engine, "releases"))], [false, false]);
});

test("a release install uses current, and an update changes no path", () => {
  const s = sandbox();
  const first = setup(s, release(s, "0.1.0"));
  assert.equal(first.status, 0, first.out);
  const current = join(s.engine, "current");
  assert.equal(readlinkSync(current), "releases/0.1.0");
  assertUses(s, current);
  const before = written(s);

  release(s, "0.2.0");
  pointCurrent(s.engine, "0.2.0");
  const viaCurrent = setup(s, current);
  assert.equal(viaCurrent.status, 0, viaCurrent.out);
  assert.equal(readlinkSync(current), "releases/0.2.0");
  assert.deepEqual(written(s), before);

  const viaOld = setup(s, join(s.engine, "releases", "0.1.0"));
  assert.match(viaOld.out, /Version in use: 0\.2\.0/);
  assert.equal(readlinkSync(current), "releases/0.2.0");
});

test("the SwiftBar plugin runs through current with a space in the path", () => {
  const s = sandbox();
  setup(s, release(s, "0.1.0"));
  const run = spawnSync("bash", [join(s.bar, "brain.5m.sh")], { env: s.env, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stderr, "");
  assert.match(run.stdout, /image=/i);
});

test("setup repairs a dangling current", () => {
  const s = sandbox();
  const folder = release(s, "0.2.0");
  symlinkSync("releases/0.1.0", join(s.engine, "current"));
  const run = setup(s, folder);
  assert.equal(run.status, 0, run.out);
  assert.equal(readlinkSync(join(s.engine, "current")), "releases/0.2.0");
});

test("a dry run of a release makes no link", () => {
  const s = sandbox();
  const run = setup(s, release(s, "0.1.0"), "--dry-run");
  assert.equal(run.status, 0, run.out);
  assert.match(run.out, /would: point .*current at 0\.1\.0/);
  assert.deepEqual(readdirSync(s.engine), ["releases"]);
});

test("setup stops when current is a real folder", () => {
  const s = sandbox();
  const folder = release(s, "0.1.0");
  mkdirSync(join(s.engine, "current"));
  const run = setup(s, folder);
  assert.equal(run.status, 1);
  assert.match(run.out, /must be a link to a version/);
  assert.equal(lstatSync(join(s.engine, "current")).isDirectory(), true);
});

test("setup refuses a brain folder inside the engine root", () => {
  const s = sandbox();
  const folder = release(s, "0.1.0");
  const run = setup({ ...s, brain: join(s.engine, "notes") }, folder);
  assert.equal(run.status, 1);
  assert.match(run.out, /cannot be inside the engine/);
});
