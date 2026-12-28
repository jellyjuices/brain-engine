import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";

const ENGINE = join(REPO, "..");
const NO_ANSWER = "http://127.0.0.1:1";

type Sandbox = { config: string; brain: string; env: NodeJS.ProcessEnv };

function sandbox(files: Record<string, string> = {}): Sandbox {
  const root = mkdtempSync(join(tmpdir(), "brain-setup-plugins-"));
  const [config, brain, home] = ["config", "brain", "home"].map((name) => join(root, name));
  [config, brain, home].forEach((dir) => mkdirSync(dir));
  Object.entries(files).forEach(([name, text]) => writeFileSync(join(config, name), text));
  return { config, brain, env: { ...process.env, HOME: home, BRAIN_CONFIG: config } };
}

function ask(s: Sandbox, question: string, input: string): string {
  const vars = `BRAIN_HOME='${s.brain}'; CONFIG='${s.config}'; ENGINE='${ENGINE}'; NODE_BIN='${process.execPath}'; NODE_DIR='${dirname(process.execPath)}'`;
  const words = `ok() { echo "ok: $1"; }; say() { echo "say: $1"; }`;
  const script = `${vars}; ${words}; . "$ENGINE/ops/scripts/setup-keys.sh"; . "$ENGINE/ops/scripts/setup-plugins.sh"; ${question}`;
  const run = spawnSync("bash", ["-c", script], { env: s.env, input, encoding: "utf8" });
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  return run.stdout;
}

const saved = (s: Sandbox) => JSON.parse(readFileSync(join(s.config, "plugins.json"), "utf8"));

test("a yes turns Hex on in plugins.json, prints its line and tries a test entry", () => {
  const s = sandbox();
  const out = ask(s, "ask_hex", `y\n${NO_ANSWER}\n`);
  assert.deepEqual(saved(s), { hex: { on: true, setup: { brain_url: NO_ANSWER } } });
  assert.match(out, /BRAIN_URL=http:\/\/127\.0\.0\.1:1 bash .*\/ops\/scripts\/hex-to-brain\.sh/);
  assert.match(out, /Nothing answered at http:\/\/127\.0\.0\.1:1/);
  assert.ok(existsSync(join(s.config, "agent-token")));
});

test("a no changes nothing", () => {
  const s = sandbox();
  ask(s, "ask_hex", "n\n");
  assert.equal(existsSync(join(s.config, "plugins.json")), false);
});

test("an owner with a Hex address from before is on, with no question to turn it on", () => {
  const s = sandbox({ env: `BRAIN_URL=${NO_ANSWER}\n` });
  const out = ask(s, "ask_hex", "\n");
  assert.match(out, /ok: The Hex plugin is on/);
  assert.equal(existsSync(join(s.config, "plugins.json")), false);
});

test("Hex turned off in Settings stays off until a yes, and keeps its address", () => {
  const off = { hex: { on: false, setup: { brain_url: NO_ANSWER } } };
  const s = sandbox({ "plugins.json": JSON.stringify(off) });
  ask(s, "ask_hex", "\n");
  assert.deepEqual(saved(s), off);
  ask(s, "ask_hex", "y\n\n");
  assert.deepEqual(saved(s), { hex: { on: true, setup: { brain_url: NO_ANSWER } } });
});

test("a bad address says how to fix it and sends no test entry", () => {
  const out = ask(sandbox(), "ask_hex", "y\nbrain.example.com\n");
  assert.match(out, /Brain address must start with http/);
  assert.doesNotMatch(out, /test entry/);
});

test("a dry run asks nothing and says it would ask about Hex", () => {
  const s = sandbox();
  const args = [join(ENGINE, "ops", "setup.sh"), "--brain", s.brain, "--no-jobs", "--no-install", "--dry-run"];
  const run = spawnSync("bash", args, { env: { ...s.env, NODE: process.execPath }, input: "", encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /would: ask about the Hex plugin/);
  assert.match(run.stdout, /would: ask about the calendar plugin/);
  assert.equal(existsSync(join(s.config, "plugins.json")), false);
});
