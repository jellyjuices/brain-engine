import { mock, test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import disk from "node:fs/promises";
import { request, type IncomingMessage } from "node:http";
import { once } from "node:events";
import { syncBuiltinESMExports } from "node:module";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { storageOf } from "../src/core/storage.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import { createServer } from "../src/interface/server.ts";
import { saveRun } from "../src/update/run-state.ts";
import { apiBrain, apiFor, TOKEN } from "./api-helpers.ts";
import { TEST_CONFIG } from "./fixture.ts";

const emptyFolder = () => mkdtempSync(join(tmpdir(), "brain-storage-"));

function put(root: string, path: string, bytes: number): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), "x".repeat(bytes));
}

function deleteDuringRead(t: TestContext, path: string): void {
  const { readdir } = disk;
  const spy = mock.method(disk, "readdir", async (...args: unknown[]) => {
    const found = await (readdir as (...a: unknown[]) => Promise<unknown>)(...args);
    rmSync(path, { force: true });
    return found;
  });
  syncBuiltinESMExports();
  t.after(() => {
    spy.mock.restore();
    syncBuiltinESMExports();
  });
}

test("storage gives recordings, files and notes in bytes, without .git, .config and a link that leads out", async (t) => {
  const [root, outside] = [emptyFolder(), emptyFolder()];
  put(root, "journal/2026-11-05.md", 10);
  put(root, ".archive/people/sam.md", 5);
  put(root, "journal/audio/2026-11-05.webm", 300);
  put(root, "resources/plan.pdf", 2000);
  put(root, "resources/song.ogg", 1000);
  put(root, ".git/objects/pack", 70_000);
  put(root, ".config/token", 80_000);
  put(outside, "other.md", 90_000);
  symlinkSync(outside, join(root, "resources/linked"));
  symlinkSync(join(outside, "other.md"), join(root, "resources/other.md"));
  const { status, data } = await (await apiFor(t, root)).call("GET", "/api/storage");
  assert.deepEqual([status, data], [200, { recordings: 300, files: 3000, notes: 15 }]);
});

test("an empty brain gives zeros", async () => {
  assert.deepEqual(await storageOf(emptyFolder()), { recordings: 0, files: 0, notes: 0 });
});

test("a file that goes away during the count is not an error", async (t) => {
  const root = emptyFolder();
  put(root, "gone.md", 10);
  put(root, "stays.md", 4);
  deleteDuringRead(t, join(root, "gone.md"));
  assert.deepEqual(await storageOf(root), { recordings: 0, files: 0, notes: 4 });
});

test("two calls at once count once, and the answer stays for one minute for its own folder only", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-05T09:00:00Z") });
  const [root, other] = [emptyFolder(), emptyFolder()];
  const first = storageOf(root);
  assert.equal(storageOf(root), first);
  await first;
  put(root, "new.md", 7);
  put(other, "new.md", 9);
  t.mock.timers.tick(59_999);
  assert.deepEqual([(await storageOf(root)).notes, (await storageOf(other)).notes], [0, 9]);
  t.mock.timers.tick(1);
  assert.equal((await storageOf(root)).notes, 7);
});

test("a restart answers first, lets a write in progress end, then stops", async (t) => {
  const root = apiBrain();
  const server = createServer(root, TOKEN, { agentTokenFile: join(root, "none"), startsAgain: () => true }).listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const headers = { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" };
  const stopped = once(server, "close");
  const add = request(`${base}/api/add`, { method: "POST", headers, agent: false });
  const added = once(add, "response");
  add.write('{"client_id":"slow-add",');
  await once(server, "request");
  const restart = await fetch(`${base}/api/restart`, { method: "POST", headers });
  assert.deepEqual([restart.status, await restart.json()], [200, { restarting: true }]);
  add.end('"text":"Oil the shed door"}');
  const [res] = (await added) as [IncomingMessage];
  const saved = JSON.parse(String((await res.toArray()).join(""))) as { path: string };
  await stopped;
  assert.deepEqual([res.statusCode, existsSync(join(root, saved.path))], [200, true]);
});

test("a restart is 409 and stops nothing when launchd does not run the server, or while an update runs", async (t) => {
  const name = process.env.XPC_SERVICE_NAME;
  t.after(() => (name === undefined ? delete process.env.XPC_SERVICE_NAME : (process.env.XPC_SERVICE_NAME = name)));
  process.env.XPC_SERVICE_NAME = "com.brain.serve";
  const child = await apiFor(t);
  const updating = await apiFor(t, apiBrain(), { startsAgain: () => true });
  saveRun(updating.root, { to: "9.9.9", step: "download", state: "running", waiting: true });
  const refused = await Promise.all([child, updating].map((api) => api.call("POST", "/api/restart", {})));
  assert.deepEqual(refused.map((r) => [r.status, r.data.error]), [
    [409, "Your home server does not start Brain again by itself, so it cannot restart from here."],
    [409, "An update is running now."],
  ]);
  const health = await Promise.all([child, updating].map((api) => api.call("GET", "/api/health")));
  assert.deepEqual(health.map((r) => r.status), [200, 200]);
});

test("a restart is 409 and stops nothing when the owner's own script runs the server", async (t) => {
  const script = join(emptyFolder(), "jobs.sh");
  writeFileSync(script, "#!/bin/sh\necho serve tunnel\n", { mode: 0o755 });
  const env = join(TEST_CONFIG, "env");
  t.after(() => rmSync(env, { force: true }));
  writeFileSync(env, `BRAIN_JOB_CONTROL=${script}\n`);
  const api = await apiFor(t, apiBrain(), { startsAgain: () => true });
  const { status, data } = await api.call("POST", "/api/restart", {});
  assert.deepEqual([status, data.error], [409, "Your own service script runs Brain, so it cannot restart from here. Restart Brain with that script on your home server."]);
  assert.equal((await api.call("GET", "/api/health")).status, 200);
});

test("a restart works as before when BRAIN_JOB_CONTROL is empty", async (t) => {
  const env = join(TEST_CONFIG, "env");
  t.after(() => rmSync(env, { force: true }));
  writeFileSync(env, "BRAIN_JOB_CONTROL=\n");
  const api = await apiFor(t, apiBrain(), { startsAgain: () => true });
  const { status, data } = await api.call("POST", "/api/restart", {});
  assert.deepEqual([status, data], [200, { restarting: true }]);
});

test("the agent token gets 403 on storage and restart", async (t) => {
  const api = await apiFor(t, apiBrain(), { startsAgain: () => true });
  const agent = issueAgentToken(api.agentFile);
  const seen = [await api.call("GET", "/api/storage", undefined, agent), await api.call("POST", "/api/restart", {}, agent), await api.call("GET", "/api/health")];
  assert.deepEqual(seen.map((r) => r.status), [403, 403, 200]);
});
