import { test } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";

const SETUP = join(REPO, "..", "ops", "setup.sh");

type Sandbox = { home: string; config: string; brain: string; env: NodeJS.ProcessEnv };

function sandbox(): Sandbox {
  const root = mkdtempSync(join(tmpdir(), "brain-setup-"));
  const home = join(root, "home");
  const config = join(root, "config");
  const brain = join(root, "brain");
  const env: NodeJS.ProcessEnv = { ...process.env, HOME: home, BRAIN_CONFIG: config, NODE: process.execPath, npm_config_prefix: join(root, "npm") };
  delete env.BRAIN_HOME;
  return { home, config, brain, env };
}

function runSetup(s: Sandbox, ...extra: string[]): string {
  const run = spawnSync("bash", [SETUP, "--brain", s.brain, "--no-jobs", "--no-install", ...extra], { env: s.env, input: "", encoding: "utf8" });
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  return run.stdout;
}

function snapshot(dir: string): Map<string, string> {
  const files = new Map<string, string>();
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const path = join(d, e.name);
      if (e.isDirectory()) {
        if (e.name !== ".git") walk(path);
        files.set(`${relative(dir, path)}/`, "");
      } else files.set(relative(dir, path), readFileSync(path).toString("base64"));
    }
  };
  walk(dir);
  return files;
}

const envOf = (s: Sandbox) => readFileSync(join(s.config, "env"), "utf8");

test("a second setup run adds no starter file and changes nothing", () => {
  const s = sandbox();
  const first = runSetup(s);
  assert.match(first, /Skipped npm install and the build/);
  assert.match(first, /: [1-9]\d* starter files added/);
  const tree = snapshot(s.brain);
  const env = envOf(s);
  assert.ok(tree.has("AGENTS.md"));

  const second = runSetup(s);
  assert.match(second, /: 0 starter files added, 0 agent files replaced/);
  assert.deepEqual(snapshot(s.brain), tree);
  assert.equal(envOf(s), env);
});

test("a second setup run keeps an extra key in env", () => {
  const s = sandbox();
  runSetup(s);
  const first = envOf(s);
  appendFileSync(join(s.config, "env"), "EXTRA_KEY=keep\n");
  runSetup(s);
  assert.equal(envOf(s), `${first}EXTRA_KEY=keep\n`);
});

test("an update replaces a changed agent file, keeps the env and the notes, and asks nothing", () => {
  const s = sandbox();
  runSetup(s);
  const starterAgents = readFileSync(join(s.brain, "AGENTS.md"), "utf8");
  const env = envOf(s);
  appendFileSync(join(s.brain, "AGENTS.md"), "An old line.\n");
  appendFileSync(join(s.brain, "inbox", "mine.md"), "My note.\n");
  const out = runSetup(s, "--update");
  assert.equal(readFileSync(join(s.brain, "AGENTS.md"), "utf8"), starterAgents);
  assert.equal(readFileSync(join(s.brain, "inbox", "mine.md"), "utf8"), "My note.\n");
  assert.equal(envOf(s), env);
  assert.match(out, /: 0 starter files added, [1-9]\d* agent files replaced/);
  assert.match(out, /Updated\. Nothing was asked, and your keys and settings stay as they are\./);
  assert.doesNotMatch(out, /Press Enter|\[y\/N\]|All set/);
});

test("an update with no brain set up stops and writes nothing", () => {
  const s = sandbox();
  const run = spawnSync("bash", [SETUP, "--brain", s.brain, "--no-jobs", "--no-install", "--update"], { env: s.env, input: "", encoding: "utf8" });
  assert.equal(run.status, 1);
  assert.match(run.stdout, /No brain is set up at .* yet\. Run ops\/setup\.sh first\./);
  assert.equal(existsSync(s.brain), false);
});

test("a dry run writes no brain folder and no env", () => {
  const s = sandbox();
  const out = runSetup(s, "--dry-run");
  assert.match(out, /Dry run finished/);
  assert.deepEqual([existsSync(s.brain), existsSync(join(s.config, "env"))], [false, false]);
});
