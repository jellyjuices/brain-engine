import { test } from "node:test";
import assert from "node:assert/strict";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { REPO } from "./fixture.ts";

const OPS = join(REPO, "..", "ops");

const FAKES: Record<string, string> = {
  cloudflared: `echo "cloudflared $*" >> "$FAKE_LOG"
case "$1 $2" in
  "tunnel list") cat "$FAKE_TUNNELS" ;;
  "tunnel create") echo "id-new $3 2026-01-01T00:00:00Z 0" >> "$FAKE_TUNNELS" ;;
esac
exit 0`,
  npm: `echo "npm $*" >> "$FAKE_LOG"
[ -n "\${FAKE_BUILD_FAIL:-}" ] && { echo "build error: boom" >&2; exit 1; }
exit 0`,
  npx: `exec "$@"`,
  wrangler: `echo "wrangler $*" >> "$FAKE_LOG"
[ -n "\${FAKE_DEPLOY_FAIL:-}" ] && { echo "deploy error: nope" >&2; exit 1; }
exit 0`,
};

type Sandbox = { home: string; config: string; log: string; env: NodeJS.ProcessEnv };

function sandbox(tunnels: string[], extra: NodeJS.ProcessEnv = {}): Sandbox {
  const root = mkdtempSync(join(tmpdir(), "brain-golive-"));
  const home = join(root, "home");
  const config = join(root, "config");
  const bin = join(root, "bin");
  const ops = join(root, "repo", "ops");
  const log = join(root, "calls.log");
  const tunnelFile = join(root, "tunnels.txt");
  for (const dir of [home, config, bin, join(ops, "config"), join(root, "repo", "worker")])
    mkdirSync(dir, { recursive: true });
  for (const [name, body] of Object.entries(FAKES))
    writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  copyFileSync(join(OPS, "go-live.sh"), join(ops, "go-live.sh"));
  copyFileSync(join(OPS, "tunnel-config.sh"), join(ops, "tunnel-config.sh"));
  copyFileSync(join(OPS, "config", "relay.env.example"), join(ops, "config", "relay.env.example"));
  for (const name of ["tunnel-config.sh", "go-live.sh"]) chmodExec(join(ops, name));
  writeFileSync(join(ops, "setup.sh"), `#!/bin/sh\necho "setup.sh" >> "$FAKE_LOG"\n`, {
    mode: 0o755,
  });
  writeFileSync(join(config, "web.env"), "APP_HOST=brain.example.com\nMAC_HOST=home.example.com\n");
  writeFileSync(
    tunnelFile,
    ["ID NAME CREATED CONNECTIONS", ...tunnels.map((t) => `${t} 2026-01-01T00:00:00Z`)].join("\n") +
      "\n",
  );
  const env: NodeJS.ProcessEnv = {
    HOME: home,
    BRAIN_CONFIG: config,
    PATH: `${bin}:/usr/bin:/bin`,
    FAKE_LOG: log,
    FAKE_TUNNELS: tunnelFile,
    ...extra,
  };
  return { home, config, log, env };
}

function chmodExec(path: string) {
  spawnSync("chmod", ["755", path]);
}

function runGoLive(s: Sandbox) {
  const script = join(s.config, "..", "repo", "ops", "go-live.sh");
  return spawnSync("bash", [script], { env: s.env, input: "", encoding: "utf8" });
}

const calls = (s: Sandbox) => (existsSync(s.log) ? readFileSync(s.log, "utf8") : "");
const relayPath = (s: Sandbox) => join(s.config, "relay.env");
const buildLog = (s: Sandbox, name: string) =>
  join(s.home, "Library", "Logs", "brain", `${name}.log`);

test("a tunnel named brain-old alone is not the tunnel brain", () => {
  const s = sandbox(["id-old brain-old"]);
  const run = runGoLive(s);
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  assert.match(calls(s), /cloudflared tunnel create brain/);
  assert.match(run.stdout, /Tunnel brain \(id-new\)/);
});

test("the exact tunnel name brain is found and not made again", () => {
  const s = sandbox(["id-old brain-old", "id-real brain"]);
  const run = runGoLive(s);
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  assert.doesNotMatch(calls(s), /tunnel create/);
  assert.match(run.stdout, /Tunnel brain \(id-real\)/);
});

test("a failed build shows its error, keeps a log and stops before the deploy", () => {
  const s = sandbox(["id-real brain"], { FAKE_BUILD_FAIL: "1" });
  const run = runGoLive(s);
  assert.equal(run.status, 1);
  assert.match(run.stdout, /build error: boom/);
  assert.ok(run.stdout.includes(buildLog(s, "build")), run.stdout);
  assert.match(readFileSync(buildLog(s, "build"), "utf8"), /build error: boom/);
  assert.doesNotMatch(calls(s), /wrangler/);
  assert.doesNotMatch(run.stdout, /Phone app deployed/);
});

test("a failed deploy shows its error, keeps a log and stops before relay.env", () => {
  const s = sandbox(["id-real brain"], { FAKE_DEPLOY_FAIL: "1" });
  const run = runGoLive(s);
  assert.equal(run.status, 1);
  assert.match(run.stdout, /deploy error: nope/);
  assert.ok(run.stdout.includes(buildLog(s, "deploy")), run.stdout);
  assert.equal(existsSync(relayPath(s)), false);
  assert.doesNotMatch(run.stdout, /Phone app deployed/);
});

test("relay.env is made from the example with mode 600 when it is missing", () => {
  const s = sandbox(["id-real brain"]);
  const run = runGoLive(s);
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  const lines = readFileSync(relayPath(s), "utf8").split("\n");
  assert.ok(lines.includes("RELAY_URL=https://brain.example.com"));
  assert.ok(lines.includes("RELAY_TOKEN="));
  assert.equal(statSync(relayPath(s)).mode & 0o777, 0o600);
});

test("a run keeps the other lines of relay.env and changes only RELAY_URL", () => {
  const s = sandbox(["id-real brain"]);
  writeFileSync(
    relayPath(s),
    "# mine\nRELAY_URL=https://old.example.com\nRELAY_TOKEN=keep-me\nOTHER=1\n",
    {
      mode: 0o600,
    },
  );
  const run = runGoLive(s);
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  assert.equal(
    readFileSync(relayPath(s), "utf8"),
    "# mine\nRELAY_URL=https://brain.example.com\nRELAY_TOKEN=keep-me\nOTHER=1\n",
  );
  assert.equal(statSync(relayPath(s)).mode & 0o777, 0o600);
});

test("go-live.sh does not use sed -i", () => {
  assert.doesNotMatch(readFileSync(join(OPS, "go-live.sh"), "utf8"), /sed -i/);
});
