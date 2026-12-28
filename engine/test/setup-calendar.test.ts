import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";

const ENGINE = join(REPO, "..");
const TOKEN = "ab".repeat(32);
const OLD = "c".repeat(40);
const WEB = "APP_HOST=brain.example.com\nD1_ID=some-id\n";

const WRANGLER = `echo "wrangler $*" >> "$FAKE/calls"
[ "$2" = list ] && { cat "$FAKE/list" 2>/dev/null; exit 0; }
[ -f "$FAKE/fail" ] && exit 1
cat > "$FAKE/sent"`;

type Sandbox = { fake: string; config: string; env: NodeJS.ProcessEnv };

function sandbox(web = WEB, fakes: Record<string, string> = {}): Sandbox {
  const root = mkdtempSync(join(tmpdir(), "brain-setup-calendar-"));
  const [fake, config, home] = ["fake", "config", "home"].map((name) => join(root, name));
  [fake, config, home].forEach((dir) => mkdirSync(dir));
  const tools = { wrangler: WRANGLER, openssl: `[ "$*" = "rand -hex 32" ] && echo ${TOKEN}` };
  Object.entries(tools).forEach(([name, body]) =>
    writeFileSync(join(fake, name), `#!/bin/sh\n${body}\n`, { mode: 0o755 }),
  );
  Object.entries(fakes).forEach(([name, text]) => writeFileSync(join(fake, name), text));
  writeFileSync(join(config, "web.env"), web);
  const { CLAUDECODE, CLAUDE_CODE_ENTRYPOINT, BRAIN_WEB_ENV, ...clean } = process.env;
  const PATH = `${fake}:${process.env.PATH}`;
  return { fake, config, env: { ...clean, HOME: home, BRAIN_CONFIG: config, FAKE: fake, PATH } };
}

function askCalendar(s: Sandbox, input: string, extra: NodeJS.ProcessEnv = {}): string {
  const script = `set -euo pipefail
    BRAIN_HOME="$HOME/brain"; CONFIG="$BRAIN_CONFIG"; ENGINE='${ENGINE}'
    NODE_BIN="$FAKE/node-link"; NODE_DIR="$FAKE"; ln -sf '${process.execPath}' "$NODE_BIN"
    ok() { echo "ok: $1"; }; say() { echo "say: $1"; }
    . "$ENGINE/ops/scripts/setup-keys.sh"; . "$ENGINE/ops/scripts/setup-plugins.sh"; ask_calendar`;
  const env = { ...s.env, ...extra };
  const run = spawnSync("bash", ["-c", script], { env, input, encoding: "utf8" });
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  return run.stdout + run.stderr;
}

const read = (s: Sandbox, name: string) => readFileSync(join(s.config, name), "utf8");
const isOn = (s: Sandbox) => JSON.parse(read(s, "plugins.json")).calendar.on;
const calls = (s: Sandbox) =>
  existsSync(join(s.fake, "calls")) ? readFileSync(join(s.fake, "calls"), "utf8") : "";
const sent = (s: Sandbox) => readFileSync(join(s.fake, "sent"), "utf8");

test("a yes makes the token, sets the Worker secret and turns the calendar on", () => {
  const s = sandbox();
  const out = askCalendar(s, "y\nn\n");
  assert.equal(read(s, "web.env"), `${WEB}CAL_TOKEN=${TOKEN}\n`);
  assert.equal(statSync(join(s.config, "web.env")).mode & 0o777, 0o600);
  assert.equal(sent(s), TOKEN);
  assert.match(calls(s), /secret put CAL_TOKEN --name brain/);
  assert.equal(isOn(s), true);
  assert.doesNotMatch(out + calls(s), new RegExp(TOKEN));
});

test("the link shows only when the owner asks for it", () => {
  const out = askCalendar(sandbox(), "y\ny\n");
  assert.ok(out.includes(`https://brain.example.com/cal/${TOKEN}.ics`));
});

test("a no changes nothing and calls no wrangler", () => {
  const s = sandbox();
  askCalendar(s, "\n");
  assert.equal(read(s, "web.env"), WEB);
  assert.equal(calls(s), "");
});

test("under an AI helper it makes no token and never calls wrangler", () => {
  const s = sandbox();
  const out = askCalendar(s, "y\ny\n", { CLAUDECODE: "1" });
  assert.match(out, /Only the owner can turn on the calendar/);
  assert.equal(read(s, "web.env"), WEB);
  assert.equal(calls(s), "");
});

test("when wrangler fails the calendar stays off, and the next run sends the same token", () => {
  const s = sandbox(`${WEB}CAL_TOKEN=${OLD}\n`, { fail: "" });
  writeFileSync(join(s.config, "plugins.json"), '{"calendar":{"on":false,"setup":{}}}');
  assert.match(askCalendar(s, "y\n"), /The calendar stays off/);
  assert.equal(isOn(s), false);
  renameSync(join(s.fake, "fail"), join(s.fake, "fixed"));
  askCalendar(s, "y\nn\n");
  assert.equal(sent(s), OLD);
  assert.equal(isOn(s), true);
});

test("a first run that fails leaves the calendar off, not half on", () => {
  const s = sandbox(WEB, { fail: "" });
  askCalendar(s, "y\n");
  assert.equal(isOn(s), false);
});

test("an owner who has the calendar already gets no question", () => {
  const s = sandbox(`${WEB}CAL_TOKEN=${OLD}\n`);
  assert.match(askCalendar(s, "y\n"), /ok: The calendar plugin is on/);
  assert.equal(calls(s), "");
});

test("a token only the Worker knows is replaced only after a second yes", () => {
  const s = sandbox(WEB, { list: '[{"name": "CAL_TOKEN"}]' });
  askCalendar(s, "y\nn\n");
  assert.equal(read(s, "web.env"), WEB);
  askCalendar(s, "y\ny\nn\n");
  assert.equal(sent(s), TOKEN);
});

test("with no app on the devices yet, it says what comes first", () => {
  const s = sandbox("APP_HOST=\nD1_ID=\n");
  assert.match(askCalendar(s, "y\n"), /Run ops\/phone\.sh/);
  assert.equal(calls(s), "");
});
