import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MAX_AUDIO } from "../src/interface/routes/voice.ts";
import { ROUTES } from "../src/interface/routes/table.ts";
import { TOKEN, withApi, type Api } from "./api-helpers.ts";

const KEYS = ["BRAIN_WHISPER_BIN", "BRAIN_WHISPER_MODEL", "BRAIN_CONFIG", "TMPDIR"] as const;
const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
let work = "";
let scratch = "";

beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), "brain-voice-route-"));
  scratch = join(work, "tmp");
  mkdirSync(join(work, "config"));
  mkdirSync(scratch);
  writeFileSync(join(work, "config", "env"), "");
  process.env.BRAIN_CONFIG = join(work, "config");
  process.env.BRAIN_WHISPER_BIN = "";
  process.env.BRAIN_WHISPER_MODEL = "";
});

afterEach(() => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

function fakeWhisper(script: string): void {
  const bin = join(work, "whisper");
  const model = join(work, "model.bin");
  writeFileSync(
    bin,
    `#!/bin/sh\necho "$4" > "${join(work, "seen-path")}"\ncp "$4" "${join(work, "seen-audio")}"\n${script}`,
  );
  chmodSync(bin, 0o755);
  writeFileSync(model, "fake model");
  process.env.BRAIN_WHISPER_BIN = bin;
  process.env.BRAIN_WHISPER_MODEL = model;
}

async function sendAudio(a: Api, audio: Buffer, auth: string | null = TOKEN) {
  process.env.TMPDIR = scratch;
  const res = await fetch(`${a.base}/api/voice`, {
    method: "POST",
    headers: { ...(auth ? { Authorization: `Bearer ${auth}` } : {}), "Content-Type": "audio/wav" },
    body: new Uint8Array(audio),
  });
  return { status: res.status, data: (await res.json()) as { text?: string; error?: string } };
}

const seenPath = () => readFileSync(join(work, "seen-path"), "utf8").trim();

test("good audio comes back as text, and the temp file is gone after", () =>
  withApi(async (a) => {
    fakeWhisper('echo "Buy milk"\necho "and eggs"\n');
    const r = await sendAudio(a, Buffer.from("RIFF fake audio"));
    assert.deepEqual([r.status, r.data], [200, { text: "Buy milk and eggs" }]);
    assert.equal(readFileSync(join(work, "seen-audio"), "utf8"), "RIFF fake audio");
    assert.equal(existsSync(seenPath()), false);
    assert.deepEqual(readdirSync(scratch), []);
  }));

test("the agent token may send audio", () =>
  withApi(async (a) => {
    fakeWhisper('echo "From a helper"\n');
    const agent = (await a.call("POST", "/api/agent-token", {})).data.token as string;
    const r = await sendAudio(a, Buffer.from("audio"), agent);
    assert.deepEqual([r.status, r.data], [200, { text: "From a helper" }]);
  }));

test("the temp file is gone after whisper fails", () =>
  withApi(async (a) => {
    fakeWhisper('echo "broken" >&2\nexit 1\n');
    const r = await sendAudio(a, Buffer.from("audio"));
    assert.equal(r.status, 500);
    assert.equal(existsSync(seenPath()), false);
    assert.deepEqual(readdirSync(scratch), []);
  }));

test("a recording over the cap is 413 and writes no file", () =>
  withApi(async (a) => {
    fakeWhisper('echo "never"\n');
    const r = await sendAudio(a, Buffer.alloc(MAX_AUDIO + 1));
    assert.equal(r.status, 413);
    assert.equal(existsSync(join(work, "seen-path")), false);
    assert.deepEqual(readdirSync(scratch), []);
  }));

test("not ready is 503 with a plain message and writes no file", () =>
  withApi(async (a) => {
    const r = await sendAudio(a, Buffer.from("audio"));
    assert.equal(r.status, 503);
    assert.match(r.data.error ?? "", /Voice is not set up/);
    assert.deepEqual(readdirSync(scratch), []);
  }));

for (const c of [
  { name: "a made-up token", auth: "made-up" },
  { name: "no token", auth: null },
]) {
  test(`${c.name} is 401 and runs no whisper`, () =>
    withApi(async (a) => {
      fakeWhisper('echo "never"\n');
      const r = await sendAudio(a, Buffer.from("audio"), c.auth);
      assert.deepEqual([r.status, existsSync(join(work, "seen-path"))], [401, false]);
    }));
}

test("health says voice true when ready, else false", () =>
  withApi(async (a) => {
    assert.equal((await a.call("GET", "/api/health", undefined, null)).data.voice, false);
    fakeWhisper("");
    assert.equal((await a.call("GET", "/api/health", undefined, null)).data.voice, true);
  }));

test("GET voice says ready false, then true once whisper is set up", () =>
  withApi(async (a) => {
    const before = (await a.call("GET", "/api/voice")).data.ready;
    fakeWhisper("");
    const after = (await a.call("GET", "/api/voice")).data.ready;
    assert.deepEqual([before, after], [false, true]);
  }));

test("the voice routes are not MCP tools", () => {
  const routes = ROUTES.filter((r) => r.path === "/api/voice");
  assert.deepEqual(
    routes.map((r) => [r.method, r.mcp]),
    [
      ["POST", false],
      ["GET", false],
    ],
  );
});
