import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";

const PHONE = join(REPO, "..", "ops", "phone.sh");

const FAKES: Record<string, string> = {
  cloudflared: `echo "cloudflared $*" >> "$FAKE_LOG"
[ "$1 $2" = "tunnel login" ] && mkdir -p "$HOME/.cloudflared" && echo cert > "$HOME/.cloudflared/cert.pem"
exit 0`,
  wrangler: `echo "wrangler $*" >> "$FAKE_LOG"
case "$1" in
  whoami) if [ -f "$HOME/.wrangler-in" ]; then echo "You are logged in with an OAuth Token"; else echo "You are not authenticated"; fi ;;
  login) touch "$HOME/.wrangler-in" ;;
  d1)
    if [ "$2" = create ]; then
      [ -f "$HOME/.d1-fail" ] && { echo "A database with that name already exists"; exit 1; }
      echo '{"d1_databases":[{"binding":"DB","database_id":"0a1b2c3d-1111-2222-3333-444455556666"}]}'
    else
      prev=""; for a in "$@"; do [ "$prev" = --config ] && cp "$a" "$HOME/.d1-config"; prev="$a"; done
      if [ -f "$HOME/.d1-dup" ] && echo "$@" | grep -q "ALTER TABLE"; then
        echo "Error: duplicate column name: from_path" >&2
        exit 1
      fi
    fi ;;
  secret)
    mkdir -p "$HOME/.secrets"
    if [ "$2" = put ]; then cat > "$HOME/.secrets/$3"; else ls "$HOME/.secrets" | sed 's/.*/{"name": "&"}/'; fi ;;
esac`,
  openssl: `n=$(cat "$FAKE_LOG.n" 2>/dev/null || echo 0); n=$((n + 1)); echo "$n" > "$FAKE_LOG.n"
printf '%064d\\n' "$n"`,
};

type Sandbox = {
  home: string;
  config: string;
  log: string;
  env: NodeJS.ProcessEnv;
  input: string;
};

function sandbox(skip: string[] = []): Sandbox {
  const root = mkdtempSync(join(tmpdir(), "brain-phone-"));
  const home = join(root, "home");
  const config = join(root, "config");
  const bin = join(root, "bin");
  const log = join(root, "calls.log");
  mkdirSync(config, { recursive: true });
  mkdirSync(home);
  mkdirSync(bin);
  writeFileSync(join(config, "token"), "server-token-for-tests\n");
  for (const [name, body] of Object.entries(FAKES)) {
    if (!skip.includes(name))
      writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  }
  const env: NodeJS.ProcessEnv = {
    HOME: home,
    BRAIN_CONFIG: config,
    PATH: `${bin}:/usr/bin:/bin`,
    FAKE_LOG: log,
    APP_HOST: "brain.example.com",
    MAC_HOST: "brain-home.example.com",
  };
  return { home, config, log, env, input: "app-password-for-tests\n" };
}

function runPhone(s: Sandbox, ...args: string[]) {
  return spawnSync("bash", [PHONE, ...args], { env: s.env, input: s.input, encoding: "utf8" });
}

function runOk(s: Sandbox, ...args: string[]): string {
  const run = runPhone(s, ...args);
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  return run.stdout;
}

const read = (s: Sandbox, name: string) => readFileSync(join(s.config, name), "utf8");
const mode = (s: Sandbox, name: string) => statSync(join(s.config, name)).mode & 0o777;
const calls = (s: Sandbox) => (existsSync(s.log) ? readFileSync(s.log, "utf8") : "");
const keyLine = (text: string, key: string) =>
  text.split("\n").find((line) => line.startsWith(`${key}=`));
const secret = (s: Sandbox, name: string) => readFileSync(join(s.home, ".secrets", name), "utf8");
const count = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0;

test("the phone setup logs in once and writes web.env and relay.env", () => {
  const s = sandbox();
  runOk(s);
  const web = read(s, "web.env");
  const relay = read(s, "relay.env");
  assert.equal(keyLine(web, "APP_HOST"), "APP_HOST=brain.example.com");
  assert.equal(keyLine(web, "MAC_HOST"), "MAC_HOST=brain-home.example.com");
  assert.match(keyLine(web, "SESSION_SECRET") ?? "", /^SESSION_SECRET=[0-9a-f]{64}$/);
  assert.equal(keyLine(relay, "RELAY_URL"), "RELAY_URL=https://brain.example.com");
  assert.match(keyLine(relay, "RELAY_TOKEN") ?? "", /^RELAY_TOKEN=[0-9a-f]{64}$/);
  assert.notEqual(
    keyLine(web, "SESSION_SECRET")?.split("=")[1],
    keyLine(relay, "RELAY_TOKEN")?.split("=")[1],
  );
  assert.deepEqual([mode(s, "web.env"), mode(s, "relay.env")], [0o600, 0o600]);
  assert.match(calls(s), /cloudflared tunnel login/);
  assert.match(calls(s), /wrangler login/);
  assert.doesNotMatch(web + relay, /server-token-for-tests/);
});

test("a second phone setup run changes nothing and does not log in again", () => {
  const s = sandbox();
  runOk(s);
  const files = [read(s, "web.env"), read(s, "relay.env")];
  writeFileSync(s.log, "");
  runOk(s);
  assert.deepEqual([read(s, "web.env"), read(s, "relay.env")], files);
  assert.doesNotMatch(calls(s), /login/);
});

test("the phone setup keeps other keys and values already set", () => {
  const s = sandbox();
  mkdirSync(s.config, { recursive: true });
  writeFileSync(join(s.config, "web.env"), "APP_HOST=kept.example.com\nD1_ID=keep-this\n", {
    mode: 0o644,
  });
  runOk(s);
  const web = read(s, "web.env");
  assert.equal(keyLine(web, "APP_HOST"), "APP_HOST=kept.example.com");
  assert.equal(keyLine(web, "D1_ID"), "D1_ID=keep-this");
  assert.equal(keyLine(read(s, "relay.env"), "RELAY_URL"), "RELAY_URL=https://kept.example.com");
  assert.equal(mode(s, "web.env"), 0o600);
});

test("a missing wrangler gives the fix line and stops", () => {
  const s = sandbox(["wrangler"]);
  const run = runPhone(s);
  assert.equal(run.status, 1);
  assert.match(run.stdout, /wrangler is missing\. Get it with: npm i -g wrangler/);
  assert.match(run.stdout, /The device setup stopped/);
  assert.equal(existsSync(join(s.config, "web.env")), false);
});

test("a missing name without a terminal stops with a plain line", () => {
  const s = sandbox();
  delete s.env.MAC_HOST;
  const run = runPhone(s);
  assert.equal(run.status, 1);
  assert.match(run.stdout, /MAC_HOST is not set\. Run ops\/phone\.sh in a terminal/);
});

test("a phone setup dry run writes nothing and logs in nowhere", () => {
  const s = sandbox();
  const out = runOk(s, "--dry-run");
  assert.match(out, /would: run cloudflared tunnel login/);
  assert.match(out, /would: run wrangler login/);
  assert.match(out, /Dry run finished/);
  assert.deepEqual(readdirSync(s.config), ["token"]);
  assert.equal(existsSync(join(s.home, ".cloudflared")), false);
  assert.doesNotMatch(calls(s), /login/);
});

test("the phone setup makes the D1 database once, saves D1_ID and adds the tables", () => {
  const s = sandbox();
  const out = runOk(s);
  assert.equal(keyLine(read(s, "web.env"), "D1_ID"), "D1_ID=0a1b2c3d-1111-2222-3333-444455556666");
  assert.equal(count(calls(s), /wrangler d1 create brain_inbox/g), 1);
  assert.match(
    calls(s),
    /wrangler d1 execute brain_inbox --remote .*--file \S+\/worker\/schema\.sql/,
  );
  assert.match(
    readFileSync(join(s.home, ".d1-config"), "utf8"),
    /database_id = "0a1b2c3d-1111-2222-3333-444455556666"/,
  );
  assert.match(out, /Run ops\/go-live\.sh yourself to put the app online\./);
});

test("the phone setup sends the four Worker secrets on stdin and never deploys", () => {
  const s = sandbox();
  runOk(s);
  const web = read(s, "web.env");
  const relay = read(s, "relay.env");
  assert.deepEqual(
    ["PASSWORD", "SESSION_SECRET", "RELAY_TOKEN", "SERVER_TOKEN"].map((name) => secret(s, name)),
    [
      "app-password-for-tests",
      keyLine(web, "SESSION_SECRET")?.split("=")[1],
      keyLine(relay, "RELAY_TOKEN")?.split("=")[1],
      "server-token-for-tests",
    ],
  );
  assert.doesNotMatch(calls(s), /app-password-for-tests|server-token-for-tests|[0-9]{64}/);
  assert.doesNotMatch(calls(s), /deploy/);
});

test("a second phone setup run makes no new D1, asks nothing and sets no secret", () => {
  const s = sandbox();
  runOk(s);
  writeFileSync(s.log, "");
  s.input = "";
  runOk(s);
  assert.doesNotMatch(calls(s), /d1 create|secret put/);
});

test("a failed D1 create stops with a plain line and saves no D1_ID", () => {
  const s = sandbox();
  writeFileSync(join(s.home, ".d1-fail"), "");
  const run = runPhone(s);
  assert.equal(run.status, 1);
  assert.match(run.stdout, /wrangler could not make the D1 database brain_inbox/);
  assert.equal(keyLine(read(s, "web.env"), "D1_ID"), "D1_ID=");
});

test("no app password without a terminal stops before any Worker secret is set", () => {
  const s = sandbox();
  s.input = "";
  const run = runPhone(s);
  assert.equal(run.status, 1);
  assert.match(run.stdout, /The app password is not set/);
  assert.doesNotMatch(calls(s), /secret put|d1 create/);
});

test("a phone setup dry run makes no D1, sets no secret and asks no password", () => {
  const s = sandbox();
  s.input = "";
  const out = runOk(s, "--dry-run");
  assert.match(out, /would: run wrangler d1 create brain_inbox/);
  assert.match(out, /would: ask for the app password/);
  assert.match(out, /would: set the Worker secret SERVER_TOKEN/);
  assert.doesNotMatch(calls(s), /d1 create|d1 execute|secret put|deploy/);
  assert.deepEqual(readdirSync(s.config), ["token"]);
});

test("the phone setup adds the from_path column to inbox", () => {
  const s = sandbox();
  runOk(s);
  assert.match(
    calls(s),
    /wrangler d1 execute brain_inbox --remote .*--command ALTER TABLE inbox ADD COLUMN from_path TEXT/,
  );
});

test("a duplicate from_path column does not stop the phone setup", () => {
  const s = sandbox();
  writeFileSync(join(s.home, ".d1-dup"), "");
  const out = runOk(s);
  assert.match(out, /from_path column already exists in inbox/);
});

test("CAL_TOKEN with 32+ characters sets the Worker secret", () => {
  const s = sandbox();
  mkdirSync(s.config, { recursive: true });
  writeFileSync(join(s.config, "web.env"), "CAL_TOKEN=" + "c".repeat(40) + "\n");
  runOk(s);
  assert.equal(secret(s, "CAL_TOKEN"), "c".repeat(40));
  assert.doesNotMatch(calls(s), /c{40}/);
});

test("CAL_TOKEN shorter than 32 characters does not set the secret", () => {
  const s = sandbox();
  mkdirSync(s.config, { recursive: true });
  writeFileSync(join(s.config, "web.env"), "CAL_TOKEN=short\n");
  const out = runOk(s);
  assert.equal(existsSync(join(s.home, ".secrets", "CAL_TOKEN")), false);
  assert.match(out, /32 characters or more/);
});

test("no CAL_TOKEN line does not set the secret", () => {
  const s = sandbox();
  mkdirSync(s.config, { recursive: true });
  writeFileSync(join(s.config, "web.env"), "APP_HOST=kept.example.com\n");
  runOk(s);
  assert.equal(existsSync(join(s.home, ".secrets", "CAL_TOKEN")), false);
});
