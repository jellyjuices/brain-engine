import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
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
esac`,
  openssl: `n=$(cat "$FAKE_LOG.n" 2>/dev/null || echo 0); n=$((n + 1)); echo "$n" > "$FAKE_LOG.n"
printf '%064d\\n' "$n"`,
};

type Sandbox = { home: string; config: string; log: string; env: NodeJS.ProcessEnv };

function sandbox(skip: string[] = []): Sandbox {
  const root = mkdtempSync(join(tmpdir(), "brain-phone-"));
  const home = join(root, "home");
  const config = join(root, "config");
  const bin = join(root, "bin");
  const log = join(root, "calls.log");
  mkdirSync(join(home, ".config", "brain"), { recursive: true });
  mkdirSync(bin);
  writeFileSync(join(home, ".config", "brain", "token"), "server-token-for-tests\n");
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
  return { home, config, log, env };
}

function runPhone(s: Sandbox, ...args: string[]) {
  return spawnSync("bash", [PHONE, ...args], { env: s.env, input: "", encoding: "utf8" });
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
  assert.equal(existsSync(s.config), false);
  assert.equal(existsSync(join(s.home, ".cloudflared")), false);
  assert.doesNotMatch(calls(s), /login/);
});
