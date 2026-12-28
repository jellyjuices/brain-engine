import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { checkForUpdate, engineVersion, readUpdate } from "../src/core/update.ts";
import { updateCommand } from "../src/interface/cli-service.ts";
import type { CliContext } from "../src/interface/cli-shared.ts";
import { apiFor } from "./api-helpers.ts";
import { BIN, makeBrain, TEST_CONFIG } from "./fixture.ts";

const SAVED = { current: "0.1.0", latest: "0.2.0", notes: "Old notes.", checked: "2026-01-01T00:00:00.000Z", etag: '"abc"' };

const configure = (text = "BRAIN_UPDATES_FROM=example-owner/example-repo\n") => writeFileSync(join(TEST_CONFIG, "env"), text);

const file = (root: string) => join(root, ".brain", "update.json");

function brainWithSaved(): string {
  const root = makeBrain();
  mkdirSync(join(root, ".brain"));
  writeFileSync(file(root), JSON.stringify(SAVED));
  return root;
}

function fakeFetch(answer: () => Response) {
  const calls: { url: string; headers: Record<string, string> }[] = [];
  const get = (async (url: string, init: RequestInit) => {
    calls.push({ url, headers: init.headers as Record<string, string> });
    return answer();
  }) as unknown as typeof fetch;
  return { calls, get };
}

const release = () => new Response(JSON.stringify({ tag_name: "v9.8.0", body: "New things." }), { status: 200, headers: { etag: '"new"' } });

const offline = () => {
  throw new TypeError("fetch failed");
};

function checkContext(root: string): CliContext {
  return { root, flags: { check: true }, report: () => {} } as unknown as CliContext;
}

test("a 200 answer writes the latest release, its notes and its etag", async () => {
  configure();
  const root = makeBrain();
  const fake = fakeFetch(release);

  await checkForUpdate(root, fake.get);

  const { checked, ...state } = JSON.parse(readFileSync(file(root), "utf8"));
  assert.deepEqual(state, { current: engineVersion(), latest: "9.8.0", notes: "New things.", etag: '"new"' });
  assert.ok(Date.parse(checked));
  assert.equal(fake.calls.length, 1);
  assert.equal(fake.calls[0].url, "https://api.github.com/repos/example-owner/example-repo/releases/latest");
  assert.equal(fake.calls[0].headers["If-None-Match"], undefined);
});

test("a 304 answer sends the saved etag and changes only checked", async () => {
  configure();
  const root = brainWithSaved();
  const fake = fakeFetch(() => new Response(null, { status: 304 }));

  await checkForUpdate(root, fake.get);

  const { checked, ...state } = readUpdate(root)!;
  const { checked: before, ...kept } = SAVED;
  assert.equal(fake.calls[0].headers["If-None-Match"], '"abc"');
  assert.deepEqual(state, kept);
  assert.notEqual(checked, before);
});

test("a network error writes nothing and the command exits clean", async () => {
  configure();
  const root = makeBrain();
  const fake = fakeFetch(offline);

  const code = await updateCommand(checkContext(root), fake.get);

  assert.equal(code, 0);
  assert.equal(fake.calls.length, 1);
  assert.equal(existsSync(file(root)), false);
});

test("an error answer keeps the saved file as it was", async () => {
  configure();
  const root = brainWithSaved();
  const fake = fakeFetch(() => new Response("rate limited", { status: 403 }));

  await checkForUpdate(root, fake.get);

  assert.deepEqual(readUpdate(root), SAVED);
});

test("with no BRAIN_UPDATES_FROM there is no request", async () => {
  configure("");
  const root = makeBrain();
  const fake = fakeFetch(release);

  const code = await updateCommand(checkContext(root), fake.get);

  assert.equal(code, 0);
  assert.equal(fake.calls.length, 0);
  assert.equal(existsSync(file(root)), false);
});

test("brain update with no --check says it is not built yet, and --check with no setting exits 0", () => {
  configure("");
  const env = { ...process.env, BRAIN_HOME: makeBrain() };
  const brain = (...args: string[]) => spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", BIN, ...args], { env, encoding: "utf8" });

  const plain = brain("update");
  const check = brain("update", "--check");

  assert.equal(plain.status, 1);
  assert.match(plain.stderr, /not built yet/);
  assert.equal(check.status, 0);
});

test("GET /api/update with no file gives the current version and no latest", async (t) => {
  const api = await apiFor(t);

  const r = await api.call("GET", "/api/update");

  assert.equal(r.status, 200);
  assert.deepEqual(r.data, { current: engineVersion(), latest: null, notes: "", checked: null });
});

test("GET /api/update reads the saved file and gives the running version", async (t) => {
  const api = await apiFor(t);
  mkdirSync(join(api.root, ".brain"), { recursive: true });
  writeFileSync(file(api.root), JSON.stringify(SAVED));

  const r = await api.call("GET", "/api/update");

  assert.deepEqual(r.data, { current: engineVersion(), latest: "0.2.0", notes: "Old notes.", checked: SAVED.checked });
});
