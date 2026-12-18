import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";

const ROOT = join(REPO, "..");
const SCRIPT = join(ROOT, "ops", "scripts", "decision.mjs");
const HOOKS = join(ROOT, "ops", "hooks");

const FIRST = {
  id: 1,
  date: "2026-01-01",
  by: "Claude",
  area: "Gates",
  decision: "One.",
  why: "Because.",
  rank: "low",
  told_owner: true,
  links: [],
};

function log(entries: object[] = [FIRST]): string {
  const file = join(mkdtempSync(join(tmpdir(), "brain-decision-")), "ai-decisions.json");
  writeFileSync(file, `${JSON.stringify({ about: "test", decisions: entries }, null, 2)}\n`);
  return file;
}

function run(file: string, ...args: string[]) {
  return spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: ROOT,
    encoding: "utf8",
    env: { ...process.env, DECISIONS_FILE: file },
  });
}

function entries(file: string) {
  return JSON.parse(readFileSync(file, "utf8")).decisions;
}

test("add picks the next id and today's date, and keeps old entries", () => {
  const file = log();
  const out = run(file, "add", "--by", "Claude", "--area", "Gates", "--rank", "high");
  assert.equal(out.status, 1, "missing --decision and --why stops the add");
  const ok = run(
    file,
    "add",
    "--by",
    "Claude",
    "--area",
    "Gates",
    "--rank",
    "high",
    "--decision",
    "Two.",
    "--why",
    "So.",
    "--links",
    "a.md, b.md",
  );
  assert.equal(ok.status, 0, ok.stderr);
  const [first, second] = entries(file);
  assert.deepEqual(first, FIRST);
  assert.equal(second.id, 2);
  assert.match(second.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(second.links, ["a.md", "b.md"]);
  assert.equal(second.told_owner, false);
});

test("owner writes a told entry that names the owner", () => {
  const file = log();
  const out = run(
    file,
    "owner",
    "--by",
    "Claude",
    "--area",
    "Voice",
    "--decision",
    "The owner approved voice.",
  );
  assert.equal(out.status, 0, out.stderr);
  const entry = entries(file)[1];
  assert.equal(entry.told_owner, true);
  assert.match(entry.by, /^Owner/);
});

test("untold lists high entries and told marks them", () => {
  const file = log([FIRST, { ...FIRST, id: 2, rank: "high", told_owner: false, decision: "Big." }]);
  assert.match(run(file, "untold").stdout, /2 2026-01-01 high \[Gates\] Big\./);
  assert.equal(run(file, "told").status, 0);
  assert.match(run(file, "untold").stdout, /No high decisions/);
});

test("check fails on a bad rank or an id that does not go up", () => {
  assert.equal(run(log(), "check").status, 0);
  assert.equal(run(log([FIRST, { ...FIRST, rank: "huge" }]), "check").status, 1);
  assert.equal(run(log([FIRST, { ...FIRST }]), "check").status, 1);
});

test("the owner-answer hook speaks only on a yes", () => {
  const hook = (prompt: string) =>
    spawnSync(process.execPath, [join(HOOKS, "owner-answer.mjs")], {
      input: JSON.stringify({ prompt }),
      encoding: "utf8",
    }).stdout;
  assert.match(hook("Voice track is approved"), /Roadmap/);
  assert.equal(hook("What is next on the roadmap?"), "");
});

test("the Stop hook holds the turn once for an untold high entry", () => {
  const folder = mkdtempSync(join(tmpdir(), "brain-stop-"));
  const file = log([{ ...FIRST, rank: "high", told_owner: false }]);
  mkdirSync(join(folder, "docs"));
  writeFileSync(join(folder, "docs", "ai-decisions.json"), readFileSync(file));
  const stop = (active: boolean) =>
    spawnSync(process.execPath, [join(HOOKS, "tell-owner.mjs")], {
      input: JSON.stringify({ stop_hook_active: active }),
      encoding: "utf8",
      env: { ...process.env, CLAUDE_PROJECT_DIR: folder },
    }).stdout;
  assert.equal(JSON.parse(stop(false)).decision, "block");
  assert.equal(stop(true), "");
});
