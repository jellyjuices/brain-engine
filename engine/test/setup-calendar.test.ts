import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";

const SCRIPTS = join(REPO, "..", "ops", "scripts");
const SETUP = join(REPO, "..", "ops", "setup.sh");
const TOKEN = "ab".repeat(32);

const FAKES: Record<string, string> = {
  openssl: `echo ${TOKEN}`,
  wrangler: `echo "wrangler $*" >> "$FAKE_LOG"
[ -f "$HOME/.no-worker" ] && exit 1
if [ "$2" = put ]; then
  [ -f "$HOME/.put-fail" ] && exit 1
  cat > "$HOME/.secret-$3"
else
  echo '[{"name": "CAL_TOKEN"}]'
fi`,
};

type Sandbox = { home: string; config: string; log: string; env: NodeJS.ProcessEnv };

function sandbox(): Sandbox {
  const root = mkdtempSync(join(tmpdir(), "brain-calendar-"));
  const home = join(root, "home");
  const config = join(root, "config");
  const bin = join(root, "bin");
  const log = join(root, "calls.log");
  mkdirSync(home);
  mkdirSync(bin);
  for (const [name, body] of Object.entries(FAKES))
    writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  const env = { HOME: home, BRAIN_CONFIG: config, PATH: `${bin}:/usr/bin:/bin`, FAKE_LOG: log };
  return { home, config, log, env };
}

function askCalendar(s: Sandbox, input: string, dry = 0) {
  const say = `ok() { echo "ok: $1"; }; say() { echo "say: $1"; }; would() { echo "would: $1"; }; stop() { echo "stop: $1"; exit 1; }`;
  const sources = ["setup-keys.sh", "worker-secrets.sh", "setup-calendar.sh"]
    .map((name) => `. "${join(SCRIPTS, name)}"`)
    .join("; ");
  const script = `set -euo pipefail; ${say}; DRY=${dry} CONFIG="$BRAIN_CONFIG"; ${sources}; ask_calendar; echo done`;
  const run = spawnSync("bash", ["-c", script], { env: s.env, input, encoding: "utf8" });
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  assert.match(run.stdout, /done\n$/);
  assert.doesNotMatch(run.stdout + run.stderr, new RegExp(TOKEN));
  return run.stdout;
}

const webFile = (s: Sandbox) => join(s.config, "web.env");
const web = (s: Sandbox) => readFileSync(webFile(s), "utf8");
const calls = (s: Sandbox) => (existsSync(s.log) ? readFileSync(s.log, "utf8") : "");
const secret = (s: Sandbox) => readFileSync(join(s.home, ".secret-CAL_TOKEN"), "utf8");

function seed(s: Sandbox, text: string) {
  mkdirSync(s.config, { recursive: true });
  writeFileSync(webFile(s), text, { mode: 0o600 });
}

test("yes makes the token, keeps the other lines and sets the Worker secret", () => {
  const s = sandbox();
  seed(s, "APP_HOST=brain.example.com\nCAL_TOKEN=\nD1_ID=keep\n");
  const out = askCalendar(s, "y\n");
  assert.equal(web(s), `APP_HOST=brain.example.com\nD1_ID=keep\nCAL_TOKEN=${TOKEN}\n`);
  assert.equal(statSync(webFile(s)).mode & 0o777, 0o600);
  assert.equal(secret(s), TOKEN);
  assert.doesNotMatch(calls(s), new RegExp(TOKEN));
  assert.match(out, /Set the Worker secret CAL_TOKEN/);
  assert.match(out, /Run ops\/go-live\.sh yourself/);
});

test("a second run asks nothing and keeps the token", () => {
  const s = sandbox();
  seed(s, "CAL_TOKEN=mine\n");
  const out = askCalendar(s, "y\n");
  assert.match(out, /already set up/);
  assert.equal(web(s), "CAL_TOKEN=mine\n");
  assert.equal(calls(s), "");
});

test("no, or no answer, changes nothing", () => {
  for (const input of ["n\n", "\n", ""]) {
    const s = sandbox();
    askCalendar(s, input);
    assert.deepEqual([existsSync(webFile(s)), calls(s)], [false, ""]);
  }
});

test("a dry run asks nothing and changes nothing", () => {
  const s = sandbox();
  const out = askCalendar(s, "y\n", 1);
  assert.match(out, /would: ask to turn on the calendar/);
  assert.deepEqual([existsSync(webFile(s)), calls(s)], [false, ""]);
});

test("with no Worker yet, yes writes the token only", () => {
  const s = sandbox();
  writeFileSync(join(s.home, ".no-worker"), "");
  const out = askCalendar(s, "y\n");
  assert.equal(web(s), `CAL_TOKEN=${TOKEN}\n`);
  assert.doesNotMatch(calls(s), /secret put/);
  assert.match(out, /ops\/phone\.sh sends the token to it later/);
});

test("a failed secret put keeps the token and lets the setup go on", () => {
  const s = sandbox();
  writeFileSync(join(s.home, ".put-fail"), "");
  const out = askCalendar(s, "y\n");
  assert.equal(web(s), `CAL_TOKEN=${TOKEN}\n`);
  assert.match(out, /could not set the Worker secret CAL_TOKEN/);
  assert.doesNotMatch(out, /go-live/);
});

test("setup.sh asks no calendar question without a terminal, and a dry run says would", () => {
  const s = sandbox();
  const env = { ...process.env, ...s.env, PATH: process.env.PATH, NODE: process.execPath };
  const args = [SETUP, "--brain", join(s.home, "brain"), "--no-jobs", "--no-install"];
  const run = (extra: string[]) =>
    spawnSync("bash", [...args, ...extra], { env, input: "y\n", encoding: "utf8" }).stdout;
  assert.match(run(["--dry-run"]), /would: ask to turn on the calendar/);
  assert.doesNotMatch(run([]), /Turn on the calendar|calendar token/);
  assert.equal(existsSync(webFile(s)), false);
});
