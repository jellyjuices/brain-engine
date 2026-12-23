import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { CliContext } from "../src/interface/cli-shared.ts";
import { runAsked } from "../src/interface/cli-update.ts";
import { readUpdate } from "../src/core/updates.ts";
import { switchTo } from "../src/update/install.ts";
import { holdLock, saveRun } from "../src/update/run-state.ts";
import { runWaiting, startUpdate } from "../src/update/update.ts";
import { BIN, REPO, TEST_CONFIG } from "./fixture.ts";
import { bad, linkOf, NEW, OLD, writeRelease } from "./update-fake.ts";
import { INSTALLED, makeWorld, type World } from "./update-world.ts";

const TEMPLATE = join(REPO, "..", "ops", "launchd", "com.brain.update.plist");
const STOPPED = "The update stopped before it ended. Try again.";

const asJob = (w: World) => runAsked({ root: w.root, flags: {}, report: () => {} } as unknown as CliContext, w.opts);
const installs = (w: World) => w.fake.calls.filter((c) => c.startsWith("npm ci")).length;
const runFile = (w: World) => readFileSync(join(w.root, ".brain", "update-run.json"), "utf8");

test("the job ends a dead run, starts the server and puts the held jobs back", async (t) => {
  const w = makeWorld(t);
  w.loaded.clear();
  saveRun(w.root, { to: NEW, step: "migrate", state: "running", passed: ["download", "install"] });
  const { at } = w.saved();
  const shown = readUpdate(w.root, w.opts.engine).run;
  assert.equal(await asJob(w), 0);
  assert.deepEqual([...w.loaded].sort(), INSTALLED);
  const { to, step, state, reason, finished, passed } = w.saved();
  assert.deepEqual({ to, step, state, reason, finished }, shown);
  assert.deepEqual([state, reason, finished, passed], ["failed", STOPPED, at, ["download", "install"]]);
  assert.deepEqual([installs(w), linkOf(w.base)], [0, OLD]);
});

test("a run that died on the new version ends as an app that did not go out", async (t) => {
  const w = makeWorld(t);
  writeRelease(join(w.base, "releases", NEW), NEW);
  switchTo(w.base, NEW);
  w.loaded.clear();
  saveRun(w.root, { to: NEW, step: "restart", state: "running" });
  const engine = join(w.base, "releases", NEW);
  assert.equal(await runWaiting(w.root, { ...w.opts, engine }), undefined);
  assert.deepEqual([w.saved().state, w.saved().reason], ["appFailed", STOPPED]);
  assert.deepEqual([...w.loaded].sort(), INSTALLED);
});

test("a dead run ends also when the server does not come back, and the log says so", async (t) => {
  const w = makeWorld(t);
  w.broken.add(OLD);
  w.loaded.clear();
  saveRun(w.root, { to: NEW, step: "migrate", state: "running" });
  assert.equal(await asJob(w), 0);
  assert.equal(w.saved().state, "failed");
  assert.match(w.fake.logged.join("\n"), /server does not answer/);
  assert.ok(w.loaded.has("com.brain.pull"));
});

test("the job never does the same update twice", async (t) => {
  const w = makeWorld(t);
  startUpdate(w.root, NEW, w.opts);
  assert.equal(await asJob(w), 0);
  assert.equal(w.saved().state, "done");
  saveRun(w.root, { to: NEW, step: "app", state: "running" });
  await asJob(w);
  await asJob(w);
  assert.equal(installs(w), 1);
});

test("the job leaves a run that is live alone", async (t) => {
  const w = makeWorld(t);
  saveRun(w.root, { to: NEW, step: "install", state: "running" });
  const before = runFile(w);
  const release = holdLock(w.root)!;
  assert.equal(await asJob(w), 0);
  release();
  assert.equal(runFile(w), before);
  assert.deepEqual(w.fake.calls, []);
});

test("an update that did not work ends the job with 0, so launchd does not start it again", async (t) => {
  const failed = makeWorld(t);
  failed.fake.answers.npm = () => bad();
  startUpdate(failed.root, NEW, failed.opts);
  assert.equal(await asJob(failed), 0);
  assert.equal(failed.saved().state, "failed");

  const noApp = makeWorld(t);
  noApp.fake.answers.wrangler = () => bad();
  startUpdate(noApp.root, NEW, noApp.opts);
  assert.equal(await asJob(noApp), 0);
  assert.equal(noApp.saved().state, "appFailed");

  const busy = makeWorld(t);
  startUpdate(busy.root, NEW, busy.opts);
  const release = holdLock(busy.root)!;
  assert.equal(await asJob(busy), 0);
  release();
});

test("with nothing to do, the job ends with 0 and changes nothing", async (t) => {
  const w = makeWorld(t);
  const env = { ...process.env, BRAIN_HOME: w.root, BRAIN_CONFIG: TEST_CONFIG };
  const done = spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", BIN, "update", "--run"], { env, encoding: "utf8" });
  assert.deepEqual([done.status, done.stdout, done.stderr], [0, "", ""]);
  assert.deepEqual(["update-run.json", "update-lock.db"].filter((name) => existsSync(join(w.root, ".brain", name))), []);

  saveRun(w.root, { to: NEW, step: "app", state: "done" });
  const before = runFile(w);
  assert.equal(await asJob(w), 0);
  assert.equal(runFile(w), before);
  assert.deepEqual(w.fake.calls, []);
});

test("the job template runs at login and after a crash, with no timer", () => {
  const plist = readFileSync(TEMPLATE, "utf8");
  assert.match(plist, /<string>update<\/string>\s*<string>--run<\/string>/);
  assert.match(plist, /<key>RunAtLoad<\/key>\s*<true\/>/);
  assert.match(plist, /<key>KeepAlive<\/key>\s*<dict>\s*<key>SuccessfulExit<\/key>\s*<false\/>\s*<\/dict>/);
  assert.doesNotMatch(plist, /StartInterval|StartCalendarInterval/);
});
