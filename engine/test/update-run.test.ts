import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bad, linkOf, NEW, ok, OLD, sumsOf, writeRelease } from "./update-fake.ts";
import { ADD, INSTALLED, makeWorld, MIGRATED, setLatest, type World } from "./update-world.ts";
import { runUpdate } from "../src/update/update.ts";

const releases = (w: World) => readdirSync(join(w.base, "releases")).sort();
const run = (w: World) => runUpdate(w.root, NEW, w.opts);
const outsideCalls = (w: World) => w.fake.calls.filter((c) => !/^(git|launchctl)/.test(c));
const stops = (w: World) => w.fake.calls.filter((c) => c.startsWith("launchctl bootout"));

function assertOldIsBack(w: World): void {
  assert.equal(linkOf(w.base), OLD);
  assert.deepEqual(releases(w), [OLD]);
  assert.deepEqual([...w.loaded].sort(), INSTALLED);
  assert.equal(w.saved().state, "failed");
  assert.ok(!w.note().includes(MIGRATED));
  assert.equal(w.git("status", "--porcelain"), "");
}

test("a good update installs, changes the notes, restarts, checks and sends the app", async (t) => {
  const w = makeWorld(t);
  w.addToNote("Not committed yet.\n");
  const done = await run(w);
  assert.deepEqual({ ...done, finished: undefined }, { to: NEW, step: "app", state: "done", finished: undefined });
  assert.equal(linkOf(w.base), NEW);
  assert.deepEqual(releases(w), [OLD, NEW]);
  assert.deepEqual(outsideCalls(w), [
    "npm ci --include=dev --no-audit --no-fund",
    "node --disable-warning=ExperimentalWarning bin/brain.ts migrate --all --write",
    "bash worker/write-config.sh",
    "wrangler d1 execute brain_inbox --remote --config worker/wrangler.toml --file worker/schema.sql",
    "wrangler deploy",
  ]);
  assert.deepEqual([...w.loaded].sort(), INSTALLED);
  assert.deepEqual(w.seen.map((s) => [s.step, s.state]), [["install", "running"], ["migrate", "running"], ["app", "running"], ["app", "running"], ["app", "running"]]);
  assert.deepEqual(w.saved().passed, ["download", "install", "migrate", "restart", "check", "app"]);
  assert.deepEqual(w.git("log", "--format=%s", "-2").split("\n"), [`Change the notes for version ${NEW}`, `Before the update to version ${NEW}`]);
  assert.equal(w.git("show", "--format=", "--name-only", "HEAD"), ".log.jsonl\nareas/health.md");
  assert.equal(w.git("status", "--porcelain"), "");
});

test("a bad checksum changes nothing", async (t) => {
  const w = makeWorld(t);
  const sums = Object.keys(w.fake.web).find((url) => url.endsWith("SHA256SUMS"))!;
  w.fake.web[sums] = () => new Response(sumsOf(Buffer.from("other")));
  const done = await run(w);
  assert.equal(done.step, "download");
  assert.match(done.reason!, /does not match the release/);
  assert.deepEqual(outsideCalls(w), []);
  assert.deepEqual(stops(w), []);
  assertOldIsBack(w);
});

test("a failed npm ci never stops the old server", async (t) => {
  const w = makeWorld(t);
  w.fake.answers.npm = () => bad("npm error /a/private/path");
  const done = await run(w);
  assert.equal(done.step, "install");
  assert.doesNotMatch(done.reason!, /\//);
  assert.deepEqual(stops(w), []);
  assertOldIsBack(w);
});

test("a new version that does not answer goes back, with the notes", async (t) => {
  const w = makeWorld(t);
  w.broken.add(NEW);
  const before = w.git("rev-parse", "HEAD");
  const done = await run(w);
  assert.deepEqual([done.step, done.reason], ["check", "The new version did not start."]);
  assertOldIsBack(w);
  assert.match(w.git("log", "--format=%s", "-1"), /^Revert "Change the notes/);
  assert.equal(w.git("merge-base", before, "HEAD"), before);
});

test("a note written on the new version stays after the way back", async (t) => {
  const w = makeWorld(t);
  w.broken.add(NEW);
  w.fake.answers.node = () => ok();
  const health = w.fake.fetch;
  let wrote = false;
  w.fake.fetch = (async (...args: Parameters<typeof fetch>) => {
    if (linkOf(w.base) === NEW && w.loaded.size && !wrote) {
      wrote = true;
      w.addToNote("Written on the new version.\n");
    }
    return health(...args);
  }) as typeof fetch;
  await run(w);
  assertOldIsBack(w);
  assert.match(w.note(), /Written on the new version\./);
});

test("notes that cannot go back stay committed, and the reason says so", async (t) => {
  const w = makeWorld(t);
  w.broken.add(NEW);
  const git = w.fake.answers.git;
  w.fake.answers.git = (args) => (args.includes("revert") && args.includes("--no-edit") ? bad("conflict") : git(args));
  const done = await run(w);
  assert.match(done.reason!, /some notes kept its changes/);
  assert.equal(linkOf(w.base), OLD);
  assert.equal(w.loaded.has("com.brain.serve"), true);
  assert.equal(w.git("status", "--porcelain"), "");
});

test("a failed migration, or a commit that fails after it, takes the notes back", async (t) => {
  const failed = makeWorld(t);
  failed.fake.answers.node = () => (failed.addToNote(MIGRATED), bad());
  assert.match((await run(failed)).reason!, /could not change/);
  assertOldIsBack(failed);

  const locked = makeWorld(t);
  const git = locked.fake.answers.git;
  let refused = false;
  locked.fake.answers.git = (args) => {
    if (refused || !args.includes(`Change the notes for version ${NEW}`)) return git(args);
    refused = true;
    return bad("index.lock exists");
  };
  assert.match((await run(locked)).reason!, /could not be saved/);
  assertOldIsBack(locked);
});

test("a server that never stops, and an old one that never starts, give their own reasons", async (t) => {
  const stuck = makeWorld(t);
  const launchctl = stuck.fake.answers.launchctl;
  stuck.fake.answers.launchctl = (args) => (args[0] === "bootout" && args[1].endsWith("serve") ? bad() : launchctl(args));
  assert.match((await run(stuck)).reason!, /did not stop/);
  assertOldIsBack(stuck);

  const down = makeWorld(t);
  down.broken.add(NEW).add(OLD);
  assert.match((await run(down)).reason!, /Restart the home server/);
  assert.equal(linkOf(down.base), OLD);
});

test("an add that waits while the notes change comes in after the way back, and stays", async (t) => {
  const w = makeWorld(t);
  w.broken.add(NEW);
  w.waitingAdd = "Call the roofer.\n";
  const node = w.fake.answers.node;
  w.fake.answers.node = (args) => {
    w.pull();
    return node(args);
  };
  await run(w);
  assert.equal(readFileSync(join(w.root, ADD), "utf8"), "Call the roofer.\n");
  assert.equal(w.git("log", "--format=%s", "--", ADD), "");
  rmSync(join(w.root, ADD));
  assertOldIsBack(w);
});

test("the update waits for the daily job, and gives up when it does not end", async (t) => {
  const w = makeWorld(t);
  w.busy = "com.brain.daily";
  assert.match((await run(w)).reason!, /still works on your notes/);
  assert.ok(!w.fake.calls.some((c) => c.includes("bootout") && c.includes("daily")));
  assertOldIsBack(w);
});

test("a job with no file to load it from again is left alone", async (t) => {
  const w = makeWorld(t);
  rmSync(join(w.agentsDir, "com.brain.pull.plist"));
  assert.equal((await run(w)).state, "done");
  assert.ok(!w.fake.calls.some((c) => c.includes("com.brain.pull")));
});

test("a schema that fails stops the deploy and keeps the new version", async (t) => {
  const w = makeWorld(t);
  w.fake.answers.wrangler = (args) => (args[0] === "d1" ? bad() : ok());
  const done = await run(w);
  assert.deepEqual([done.step, done.state], ["app", "appFailed"]);
  assert.ok(!outsideCalls(w).includes("wrangler deploy"));
  assert.equal(linkOf(w.base), NEW);
});

test("a failed deploy keeps the new version", async (t) => {
  const w = makeWorld(t);
  w.fake.answers.wrangler = () => bad("token abc123 at /a/path");
  const done = await run(w);
  assert.deepEqual([done.step, done.state], ["app", "appFailed"]);
  assert.doesNotMatch(done.reason!, /abc123|\//);
  assert.equal(linkOf(w.base), NEW);
  assert.ok(w.note().includes(MIGRATED));
});

test("no web.env means no app step", async (t) => {
  const w = makeWorld(t);
  rmSync(process.env.BRAIN_WEB_ENV!);
  assert.equal((await run(w)).state, "done");
  assert.deepEqual(outsideCalls(w).filter((c) => /^(bash|wrangler)/.test(c)), []);
});

test("a web.env with only the calendar token means no app step", async (t) => {
  const w = makeWorld(t);
  writeFileSync(process.env.BRAIN_WEB_ENV!, "CAL_TOKEN=made-up\n");
  assert.equal((await run(w)).state, "done");
  assert.deepEqual(outsideCalls(w).filter((c) => /^(bash|wrangler)/.test(c)), []);
});

test("only the new version and the one before it stay", async (t) => {
  const w = makeWorld(t);
  for (const version of ["0.0.8", "0.1.5"]) writeRelease(join(w.base, "releases", version), version);
  await run(w);
  assert.deepEqual(releases(w), [OLD, NEW]);
});

test("an update is refused for a checkout, a version that is not the latest or newer, and a brain with no history", async (t) => {
  const w = makeWorld(t);
  await assert.rejects(runUpdate(w.root, "0.3.0", w.opts), /not the latest/);
  await assert.rejects(runUpdate(w.root, NEW, { ...w.opts, engine: undefined }), /git checkout/);
  setLatest(w.root, OLD);
  await assert.rejects(runUpdate(w.root, OLD, w.opts), /not newer/);
  setLatest(w.root, NEW);
  renameSync(join(w.root, ".git"), join(w.root, ".git-away"));
  await assert.rejects(run(w), /no history/);
  assert.deepEqual(w.fake.calls, []);
  assert.equal(existsSync(join(w.root, ".brain", "update-run.json")), false);
});

test("two runs at once: the second is refused and does not touch the first", async (t) => {
  const w = makeWorld(t);
  const first = run(w);
  await assert.rejects(run(w), /running now/);
  assert.equal((await first).state, "done");
});
