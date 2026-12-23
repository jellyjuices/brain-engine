import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";

const SETUP = join(REPO, "..", "ops", "setup.sh");

function setupWith(jobs: string) {
  const root = mkdtempSync(join(tmpdir(), "brain-script-"));
  const [bin, config, home, log] = ["bin", "config", "home", "calls.log"].map((name) => join(root, name));
  mkdirSync(bin);
  mkdirSync(config);
  writeFileSync(log, "");
  const program = (name: string, body: string) => {
    writeFileSync(join(bin, name), `#!/bin/sh\necho "${name} $*" >> "${log}"\n${body}\n`, { mode: 0o755 });
    return join(bin, name);
  };
  program("launchctl", '[ "$1" != print ]');
  program("defaults", "exit 1");
  program("open", "exit 0");
  const script = program("own-jobs", `[ "$1" != jobs ] || echo "${jobs}"`);
  writeFileSync(join(config, "env"), `BRAIN_JOB_CONTROL=${script}\n`);
  const env: NodeJS.ProcessEnv = { ...process.env, PATH: `${bin}:${process.env.PATH}`, HOME: home, BRAIN_CONFIG: config, NODE: process.execPath, npm_config_prefix: join(root, "npm") };
  delete env.BRAIN_HOME;
  const run = spawnSync("bash", [SETUP, "--brain", join(root, "brain"), "--no-install"], { env, input: "", encoding: "utf8" });
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  const file = (label: string) => join(home, "Library", "LaunchAgents", `${label}.plist`);
  const plist = (label: string) => existsSync(file(label));
  return { calls: readFileSync(log, "utf8"), plist, text: (label: string) => readFileSync(file(label), "utf8"), root };
}

test("setup fills every word of a job file", () => {
  const { text, root } = setupWith("serve");
  const daily = text("com.brain.daily");
  assert.doesNotMatch(daily.replace(/<!--.*?-->/s, ""), /__/);
  assert.match(daily, /<string>\/.*\/ops\/daily\.sh<\/string>/);
  assert.ok(daily.includes(`<key>BRAIN_HOME</key><string>${join(root, "brain")}</string>`), daily);
  assert.ok(daily.includes(`<string>${join(root, "home", "Library", "Logs", "brain", "daily.log")}</string>`), daily);
});

test("setup restarts a listed job with the owner's script and loads the others in launchd", () => {
  const { calls, plist } = setupWith("serve pull");
  assert.match(calls, /launchctl disable gui\/\d+\/com\.brain\.serve\n(own-jobs jobs\n)?own-jobs stop serve\nown-jobs start serve/);
  assert.doesNotMatch(calls, /launchctl bootstrap .*com\.brain\.serve/);
  assert.match(calls, /launchctl bootstrap .*com\.brain\.daily/);
  assert.deepEqual([plist("com.brain.serve"), plist("com.brain.daily")], [false, true]);
});

test("setup writes no launchd file when the script runs every job", () => {
  const { calls, plist } = setupWith("serve tunnel pull daily");
  assert.doesNotMatch(calls, /launchctl bootstrap/);
  assert.deepEqual([plist("com.brain.serve"), plist("com.brain.daily")], [false, false]);
});
