import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { BIN, makeBrain, REPO, TEST_CONFIG } from "./fixture.ts";
import { apiFor } from "./api-helpers.ts";
import { checkUpdate, compareVersions, readUpdate } from "../src/core/updates.ts";
import { engineVersion } from "../src/core/engine.ts";

const FEED = "https://api.github.com/repos/someone/fork/releases/latest";

function useFeed(t: TestContext) {
  process.env.BRAIN_UPDATES_FROM = "someone/fork";
  t.after(() => delete process.env.BRAIN_UPDATES_FROM);
}

function feed(...answers: (Response | Error)[]) {
  const seen: { url: string; headers: Record<string, string> }[] = [];
  const send = (async (url: string, init: { headers: Record<string, string> }) => {
    seen.push({ url, headers: init.headers });
    const answer = answers.shift();
    if (!answer || answer instanceof Error) throw answer ?? new Error("no answer left");
    return answer;
  }) as unknown as typeof fetch;
  return { send, seen };
}

const release = (tag: string, notes = "Faster find.") => new Response(JSON.stringify({ tag_name: tag, body: notes }), { status: 200, headers: { etag: '"abc"' } });
const saved = (root: string) => JSON.parse(readFileSync(join(root, ".brain", "update.json"), "utf8"));

test("versions compare as numbers", () => {
  assert.equal(compareVersions("0.10.0", "0.9.0"), 1);
  assert.equal(compareVersions("0.9.0", "0.10.0"), -1);
  assert.equal(compareVersions("1.0.0", "1.0.0"), 0);
});

test("a new release is saved, and the next check sends its ETag", async (t) => {
  useFeed(t);
  const root = makeBrain();
  const { send, seen } = feed(release("v999.0.0"), new Response(null, { status: 304 }));
  assert.equal(await checkUpdate(root, { fetch: send, now: new Date("2026-05-01T00:00:00Z") }), "checked");
  assert.deepEqual(saved(root), { latest: "999.0.0", notes: "Faster find.", etag: '"abc"', current: engineVersion(), checked: "2026-05-01T00:00:00.000Z" });
  assert.equal(await checkUpdate(root, { fetch: send, now: new Date("2026-05-02T00:00:00Z") }), "checked");
  assert.equal(saved(root).checked, "2026-05-02T00:00:00.000Z");
  assert.equal(saved(root).latest, "999.0.0");
  assert.deepEqual(seen.map((s) => s.url), [FEED, FEED]);
  assert.deepEqual(seen[0].headers, { Accept: "application/vnd.github+json", "User-Agent": "brain-engine" });
  assert.equal(seen[1].headers["If-None-Match"], '"abc"');
  assert.deepEqual(readUpdate(root), { current: engineVersion(), latest: "999.0.0", notes: "Faster find.", checked: "2026-05-02T00:00:00.000Z", ready: true, source: "git" });
});

test("a feed with no release clears the old one", async (t) => {
  useFeed(t);
  const root = makeBrain();
  const { send } = feed(release("v999.0.0"), new Response("{}", { status: 404 }));
  await checkUpdate(root, { fetch: send });
  assert.equal(await checkUpdate(root, { fetch: send }), "checked");
  assert.equal(saved(root).latest, undefined);
  assert.equal(saved(root).etag, undefined);
  assert.equal(readUpdate(root).ready, false);
});

test("a bad body, a refusal and no network keep the last good answer, say so and try once", async (t) => {
  useFeed(t);
  const root = makeBrain();
  await checkUpdate(root, { fetch: feed(release("v999.0.0")).send });
  const before = saved(root);
  const bad = [new Response("not json"), new Response("null"), release("nightly"), new Response("{}", { status: 403 }), new TypeError("fetch failed")];
  for (const answer of bad) {
    const { send, seen } = feed(answer);
    assert.equal(await checkUpdate(root, { fetch: send }), "failed");
    assert.equal(seen.length, 1);
    assert.deepEqual(saved(root), { ...before, checkFailed: true });
  }
  assert.equal(readUpdate(root).checkFailed, true);
  assert.equal(await checkUpdate(root, { fetch: feed(new Response(null, { status: 304 })).send }), "checked");
  assert.equal(readUpdate(root).checkFailed, undefined);
});

test("no feed set, or a bad one, means no call", async (t) => {
  const root = makeBrain();
  const { send, seen } = feed();
  assert.equal(await checkUpdate(root, { fetch: send }), "no-feed");
  process.env.BRAIN_UPDATES_FROM = "https://example.com/x";
  t.after(() => delete process.env.BRAIN_UPDATES_FROM);
  assert.equal(await checkUpdate(root, { fetch: send }), "no-feed");
  assert.equal(seen.length, 0);
  assert.equal(existsSync(join(root, ".brain", "update.json")), false);
});

test("the read route never calls out, and the check route calls once", async (t) => {
  useFeed(t);
  const api = await apiFor(t);
  const real = globalThis.fetch;
  const outside: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init?: RequestInit) => {
    if (url.startsWith(api.base)) return real(url, init);
    outside.push(url);
    if (outside.length > 1) throw new TypeError("fetch failed");
    return release("v999.0.0");
  });
  const before = await api.call("GET", "/api/update");
  assert.deepEqual(before.data, { current: engineVersion(), ready: false, source: "git" });
  assert.deepEqual(outside, []);
  const checked = await api.call("POST", "/api/update/check", {});
  assert.equal(checked.status, 200);
  assert.equal(checked.data.latest, "999.0.0");
  const failed = await api.call("POST", "/api/update/check", {});
  assert.equal(failed.status, 200);
  assert.deepEqual(failed.data, { ...checked.data, checkFailed: true });
  assert.deepEqual(outside, [FEED, FEED]);
});

test("brain update refuses a git checkout, and --check says when no address is set", () => {
  const root = makeBrain();
  const env = { ...process.env, BRAIN_HOME: root, BRAIN_CONFIG: TEST_CONFIG };
  const run = (...args: string[]) => spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", BIN, "update", ...args], { env, encoding: "utf8" });
  const update = run();
  assert.equal(update.status, 1);
  assert.match(update.stderr, /This engine is a git checkout\. Update it with git\./);
  assert.equal(run("--run").status, 0);
  const check = run("--check");
  assert.equal(check.status, 0, check.stderr);
  assert.match(check.stdout, /No release address is set/);
});

test("a failed update check does not stop the daily job", () => {
  const dir = mkdtempSync(join(tmpdir(), "brain daily-"));
  const brain = join(dir, "brain");
  const config = join(dir, "config");
  const log = join(dir, "calls.log");
  const node = join(dir, "node");
  for (const d of [brain, config]) mkdirSync(d);
  writeFileSync(node, `#!/bin/sh\necho "$3 $4" >> "${log}"\n[ "$3" = update ] && exit 1\nexit 0\n`);
  chmodSync(node, 0o755);
  writeFileSync(join(brain, "note.md"), "A made-up note.\n");
  const env = { HOME: dir, PATH: "/usr/bin:/bin", BRAIN_CONFIG: config, BRAIN_HOME: brain, NODE: node, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.com", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.com" };
  assert.equal(spawnSync("git", ["init", "-q"], { cwd: brain, env }).status, 0);
  const run = spawnSync("bash", [join(REPO, "..", "ops", "daily.sh")], { env, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /committed/);
  assert.equal(readFileSync(log, "utf8"), "index \ncheck \nupdate --check\n");
});

function repoFrom(url: string): string {
  const script = '. "$0"; repo_from_url "$1" || true';
  return spawnSync("bash", ["-c", script, join(REPO, "..", "ops", "scripts", "engine-dir.sh"), url], { encoding: "utf8" }).stdout;
}

test("the release address comes from a GitHub remote only", () => {
  for (const url of [
    "https://github.com/someone/fork.git",
    "https://github.com/someone/fork/",
    "https://user:secret@github.com/someone/fork",
    "git@github.com:someone/fork.git",
    "ssh://git@github.com/someone/fork.git",
  ])
    assert.equal(repoFrom(url), "someone/fork", url);
  for (const url of ["", "https://gitlab.com/someone/fork.git", "git@example.com:someone/fork.git", "/local/path/fork.git", "https://example.com/@github.com/a/b"])
    assert.equal(repoFrom(url), "", url);
});
