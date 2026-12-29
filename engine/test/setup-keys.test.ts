import { test } from "node:test";
import assert from "node:assert/strict";
import {
  appendFileSync,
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
const KEYS = join(OPS, "scripts", "setup-keys.sh");

type Sandbox = { config: string; env: NodeJS.ProcessEnv };

function sandbox(): Sandbox {
  const root = mkdtempSync(join(tmpdir(), "brain-keys-"));
  const config = join(root, "config");
  return {
    config,
    env: { ...process.env, HOME: join(root, "home"), BRAIN_CONFIG: config, NODE: process.execPath },
  };
}

function askKeys(s: Sandbox, input: string) {
  const script = `ok() { echo "ok: $1"; }; say() { echo "say: $1"; }; CONFIG="$BRAIN_CONFIG"; . "${KEYS}"; ask_keys`;
  const run = spawnSync("bash", ["-c", script], { env: s.env, input, encoding: "utf8" });
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  return run;
}

const outsideFile = (s: Sandbox) => join(s.config, "outside.env");
const webFile = (s: Sandbox) => join(s.config, "web.env");
const mode = (path: string) => statSync(path).mode & 0o777;

test("each key lands in its own file with mode 600", () => {
  const s = sandbox();
  const run = askKeys(s, "figma-secret\nslack-secret\n\ncf-secret\n");
  assert.equal(
    readFileSync(outsideFile(s), "utf8"),
    "SLACK_CLIENT_ID=figma-secret\nSLACK_CLIENT_SECRET=slack-secret\n",
  );
  assert.equal(readFileSync(webFile(s), "utf8"), "CF_API_TOKEN=cf-secret\n");
  assert.deepEqual([mode(outsideFile(s)), mode(webFile(s))], [0o600, 0o600]);
  assert.doesNotMatch(run.stdout + run.stderr, /figma-secret|slack-secret|cf-secret/);
});

test("an empty answer skips a key and writes no file", () => {
  const s = sandbox();
  askKeys(s, "\n\n\n\n");
  assert.deepEqual([existsSync(outsideFile(s)), existsSync(webFile(s))], [false, false]);
});

test("a second run asks nothing and changes nothing", () => {
  const s = sandbox();
  askKeys(s, "figma-secret\nslack-secret\ngoogle-secret\ncf-secret\n");
  const before = [readFileSync(outsideFile(s), "utf8"), readFileSync(webFile(s), "utf8")];
  const run = askKeys(s, "other-1\nother-2\nother-3\nother-4\n");
  assert.equal(run.stdout.match(/is already set/g)?.length, 4);
  assert.deepEqual(
    [readFileSync(outsideFile(s), "utf8"), readFileSync(webFile(s), "utf8")],
    before,
  );
});

test("other keys in the files stay", () => {
  const s = sandbox();
  mkdirSync(s.config, { recursive: true });
  writeFileSync(webFile(s), "MCP_HOST=door.example.com\n", { mode: 0o644 });
  askKeys(s, "\n\n\ncf-secret\n");
  assert.equal(
    readFileSync(webFile(s), "utf8"),
    "MCP_HOST=door.example.com\nCF_API_TOKEN=cf-secret\n",
  );
  assert.equal(mode(webFile(s)), 0o600);
  appendFileSync(outsideFile(s), "EXTRA=keep\n");
  askKeys(s, "figma-secret\n\n\n");
  assert.equal(readFileSync(outsideFile(s), "utf8"), "EXTRA=keep\nSLACK_CLIENT_ID=figma-secret\n");
});

test("a token with spaces and quotes survives a source of the file", () => {
  const s = sandbox();
  askKeys(s, "a b'c\"d\n\n\n\n");
  const run = spawnSync("bash", ["-c", `. "${outsideFile(s)}"; printf '%s' "$SLACK_CLIENT_ID"`], {
    encoding: "utf8",
  });
  assert.equal(run.stdout, "a b'c\"d");
});
