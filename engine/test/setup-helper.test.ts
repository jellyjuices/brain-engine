import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";

const OPS = join(REPO, "..", "ops");
const SETUP = join(OPS, "setup.sh");
const TOKEN = "made-up-old-token";
const NEW_TOKEN = "made-up new'token";
const SET = `NODE=/usr/bin/node\nBRAIN_HELPER_URL=http://127.0.0.1:11434\nBRAIN_HELPER_MODEL=old-model\nBRAIN_HELPER_TOKEN=${TOKEN}\nEXTRA=keep\n`;
const LARGE_LINE = "BRAIN_HELPER_MODEL_SPLIT=large-model\n";

interface Sandbox {
  root: string;
  config: string;
  pointer: string;
}

function sandbox(env?: string): Sandbox {
  const root = mkdtempSync(join(tmpdir(), "brain-helper-"));
  const s = { root, config: join(root, "config"), pointer: join(root, "pointer") };
  mkdirSync(s.config);
  mkdirSync(s.pointer);
  if (env !== undefined) writeFileSync(join(s.config, "env"), env);
  return s;
}

const envOf = (s: Sandbox) => readFileSync(join(s.config, "env"), "utf8");

function answers(s: Sandbox, ...lines: string[]): string {
  const configValue = readFileSync(SETUP, "utf8").match(/^config_value\(\) \{\n[\s\S]*?\n\}\n/m)![0];
  const script = `set -euo pipefail; ok() { echo "ok: $1"; }; say() { echo "say: $1"; }; DRY=0 CONFIG="${s.config}" POINTER="${s.pointer}"
${configValue}
. "${join(OPS, "scripts", "setup-helper.sh")}"; helper_questions; echo finished`;
  const run = spawnSync("/bin/bash", ["-c", script], { input: lines.map((l) => `${l}\n`).join(""), encoding: "utf8" });
  const out = run.stdout + run.stderr;
  assert.match(run.stdout, /finished\n$/, out);
  assert.ok(!out.includes(TOKEN) && !out.includes(NEW_TOKEN), "a token was printed");
  return out;
}

const readBack = (s: Sandbox, key: string) => spawnSync("bash", ["-c", `. "${join(s.config, "env")}"; printf '%s' "\${${key}:-}"`], { encoding: "utf8" }).stdout;

test("a first yes writes the address, the model and the token, and keeps the other lines", () => {
  const s = sandbox("EXTRA=keep");
  answers(s, "y", "http://127.0.0.1:8080", "fast", NEW_TOKEN);
  assert.match(envOf(s), /^EXTRA=keep\nBRAIN_HELPER_URL=http:\/\/127\.0\.0\.1:8080\nBRAIN_HELPER_MODEL=fast\nBRAIN_HELPER_TOKEN=/);
  assert.deepEqual([readBack(s, "BRAIN_HELPER_TOKEN"), statSync(join(s.config, "env")).mode & 0o777], [NEW_TOKEN, 0o600]);
});

test("a change replaces the three lines and keeps the rest", () => {
  const s = sandbox(SET);
  const out = answers(s, "y", "http://localhost:8797", "fast-general", NEW_TOKEN);
  assert.match(out, /The home helper is on: old-model at http:\/\/127\.0\.0\.1:11434/);
  assert.deepEqual(envOf(s).split("\n").slice(0, 4), ["NODE=/usr/bin/node", "EXTRA=keep", "BRAIN_HELPER_URL=http://localhost:8797", "BRAIN_HELPER_MODEL=fast-general"]);
  assert.equal(readBack(s, "BRAIN_HELPER_TOKEN"), NEW_TOKEN);
});

test("Enter keeps the address, the model and the token", () => {
  const s = sandbox(SET);
  answers(s, "y", "", "", "");
  assert.deepEqual(["URL", "MODEL", "TOKEN"].map((k) => readBack(s, `BRAIN_HELPER_${k}`)), ["http://127.0.0.1:11434", "old-model", TOKEN]);
});

test("a dash removes the token, from an old config file too", () => {
  const s = sandbox(SET);
  writeFileSync(join(s.pointer, "env"), `BRAIN_HOME=/notes\nBRAIN_HELPER_TOKEN=${TOKEN}\n`);
  answers(s, "y", "", "", "-");
  assert.deepEqual([envOf(s).includes("TOKEN"), readFileSync(join(s.pointer, "env"), "utf8")], [false, "BRAIN_HOME=/notes\n"]);
});

for (const reply of ["n", ""]) {
  test(`the answer "${reply}" on a helper that is set changes nothing`, () => {
    const s = sandbox(SET);
    answers(s, reply);
    assert.equal(envOf(s), SET);
  });
}

test("off takes away the address only, and a later yes offers the rest again", () => {
  const s = sandbox(SET);
  assert.match(answers(s, "off"), /Home helper is off/);
  assert.equal(envOf(s), SET.replace("BRAIN_HELPER_URL=http://127.0.0.1:11434\n", ""));
  answers(s, "y", "http://127.0.0.1:8080", "", "");
  assert.deepEqual([readBack(s, "BRAIN_HELPER_MODEL"), readBack(s, "BRAIN_HELPER_TOKEN")], ["old-model", TOKEN]);
});

test("an address on another machine changes nothing and says why", () => {
  for (const url of ["http://192.168.1.20:8080", "http://127.0.0.1.example.com", "127.0.0.1:8080"]) {
    const s = sandbox(SET);
    assert.match(answers(s, "y", url, "fast", ""), /Nothing changed\. The address must be on this home server/);
    assert.equal(envOf(s), SET);
  }
});

test("a change shows the models of single jobs and keeps them unless the owner says yes", () => {
  for (const [reply, kept] of [["n", true], ["y", false]] as const) {
    const s = sandbox(SET + LARGE_LINE);
    assert.match(answers(s, "y", "", "fast", "", reply), /BRAIN_HELPER_MODEL_SPLIT=large-model/);
    assert.deepEqual([envOf(s).includes(LARGE_LINE), readBack(s, "BRAIN_HELPER_MODEL")], [kept, "fast"]);
  }
});

function runSetup(s: Sandbox, brain: string, ...extra: string[]) {
  const env = { ...process.env, HOME: join(s.root, "home"), BRAIN_CONFIG: s.config, NODE: process.execPath };
  return spawnSync("bash", [SETUP, "--brain", brain, "--helper", ...extra], { env, input: "", encoding: "utf8" });
}

test("setup.sh --helper runs no other step", () => {
  const s = sandbox(SET);
  const brain = join(s.root, "brain");
  mkdirSync(brain);
  writeFileSync(join(brain, "AGENTS.md"), "# Mine\n");
  const run = runSetup(s, brain);
  assert.deepEqual([run.status, run.stdout.trim().split("\n").length, envOf(s), existsSync(join(brain, "areas"))], [0, 1, SET, false]);
  assert.match(run.stdout, /Home helper is already set/);
});

test("setup.sh --helper stops when no brain is set up", () => {
  const s = sandbox();
  const run = runSetup(s, join(s.root, "none"));
  assert.deepEqual([run.status, existsSync(join(s.root, "none"))], [1, false]);
});
