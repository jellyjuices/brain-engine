import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { apiFor } from "./api-helpers.ts";
import { BIN, REPO, TEST_CONFIG } from "./fixture.ts";
import { bad, linkOf, NEW, OLD } from "./update-fake.ts";
import { INSTALLED, makeWorld, type World } from "./update-world.ts";
import { readUpdate } from "../src/core/updates.ts";
import { holdLock, saveRun } from "../src/update/run-state.ts";
import { runWaiting, startApp, startUpdate } from "../src/update/update.ts";

const kicks = (w: World) => w.fake.calls.filter((c) => /kickstart .*com\.brain\.update$/.test(c)).length;
const status = (w: World) => readUpdate(w.root, w.opts.engine);

test("a tap asks the job, and the job does the update once", async (t) => {
  const w = makeWorld(t);
  startUpdate(w.root, NEW, w.opts);
  assert.equal(kicks(w), 1);
  assert.deepEqual(status(w).run, { to: NEW, step: "download", state: "running" });
  assert.throws(() => startUpdate(w.root, NEW, w.opts), /running now/);
  assert.equal(kicks(w), 1);
  assert.equal((await runWaiting(w.root, w.opts))?.state, "done");
  assert.equal(linkOf(w.base), NEW);
  assert.equal(await runWaiting(w.root, w.opts), undefined);
});

test("a job that does not start leaves no run behind", (t) => {
  const w = makeWorld(t);
  w.fake.answers.launchctl = () => bad("Could not find service");
  assert.throws(() => startUpdate(w.root, NEW, w.opts), /did not start/);
  assert.equal(existsSync(join(w.root, ".brain", "update-run.json")), false);
  assert.equal(status(w).run, undefined);
});

test("a run that died reads as failed and does not block the next one", async (t) => {
  const w = makeWorld(t);
  saveRun(w.root, { to: NEW, step: "install", state: "running" });
  const { run } = status(w);
  assert.deepEqual([run?.step, run?.state, run?.reason], ["install", "failed", "The update stopped before it ended. Try again."]);
  startUpdate(w.root, NEW, w.opts);
  assert.equal((await runWaiting(w.root, w.opts))?.state, "done");
});

test("a run that holds the lock reads as running", (t) => {
  const w = makeWorld(t);
  saveRun(w.root, { to: NEW, step: "install", state: "running" });
  const release = holdLock(w.root)!;
  assert.equal(status(w).run?.state, "running");
  release();
  assert.equal(status(w).run?.state, "failed");
});

test("a tap that no job took in a minute is over", async (t) => {
  const w = makeWorld(t);
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  startUpdate(w.root, NEW, w.opts);
  t.mock.timers.tick(61_000);
  assert.equal(status(w).run?.state, "failed");
  assert.equal(await runWaiting(w.root, w.opts), undefined);
  assert.equal(linkOf(w.base), OLD);
});

test("the app step runs alone after it failed, and only then", async (t) => {
  const w = makeWorld(t);
  assert.throws(() => startApp(w.root, w.opts), /does not need/);
  const wrangler = w.fake.answers.wrangler;
  w.fake.answers.wrangler = () => bad();
  startUpdate(w.root, NEW, w.opts);
  assert.equal((await runWaiting(w.root, w.opts))?.state, "appFailed");
  const next = { ...w.opts, engine: join(w.base, "releases", NEW) };
  w.fake.answers.wrangler = wrangler;
  w.fake.calls.length = 0;
  startApp(w.root, next);
  assert.deepEqual(readUpdate(w.root, next.engine).run, { to: NEW, step: "app", state: "running" });
  assert.equal((await runWaiting(w.root, next))?.state, "done");
  assert.deepEqual(w.fake.calls.filter((c) => !c.startsWith("launchctl")).map((c) => c.split(" ").slice(0, 2).join(" ")), ["bash worker/write-config.sh", "wrangler d1", "wrangler deploy"]);
});

test("a run that died after the new version started can send the app again, and the held jobs load", async (t) => {
  const w = makeWorld(t);
  w.loaded.delete("com.brain.pull");
  w.loaded.delete("com.brain.daily");
  saveRun(w.root, { to: OLD, step: "check", state: "running" });
  assert.equal(status(w).run?.state, "appFailed");
  startApp(w.root, w.opts);
  assert.equal(kicks(w), 1);
  assert.equal((await runWaiting(w.root, w.opts))?.state, "done");
  assert.deepEqual([...w.loaded].sort(), INSTALLED);
});

test("the next update loads the jobs a dead run held, also when the download fails", async (t) => {
  const w = makeWorld(t);
  w.loaded.delete("com.brain.pull");
  saveRun(w.root, { to: NEW, step: "migrate", state: "running" });
  w.fake.web = {};
  startUpdate(w.root, NEW, w.opts);
  assert.equal((await runWaiting(w.root, w.opts))?.state, "failed");
  assert.deepEqual([...w.loaded].sort(), INSTALLED);
});

test("the routes refuse a git checkout, a call with no version, and an agent", async (t) => {
  const api = await apiFor(t);
  const refused = await api.call("POST", "/api/update", { version: "999.0.0" });
  assert.deepEqual([refused.status, refused.data.error], [409, "This engine is a git checkout. Update it with git."]);
  assert.equal((await api.call("POST", "/api/update/app", {})).status, 409);
  assert.equal((await api.call("POST", "/api/update", {})).status, 400);
  const { data } = await api.call("POST", "/api/agent-token", {});
  for (const path of ["/api/update", "/api/update/app"]) assert.equal((await api.call("POST", path, { version: "999.0.0" }, data.token)).status, 403);
});

test("the job template runs once when asked, with no timer", () => {
  const plist = readFileSync(join(REPO, "..", "ops", "launchd", "com.brain.update.plist"), "utf8");
  assert.match(plist, /<string>update<\/string>\s*<string>--run<\/string>/);
  assert.doesNotMatch(plist, /RunAtLoad|KeepAlive|StartInterval|StartCalendarInterval/);
});

test("brain migrate --all changes the notes and leaves the keys where they are", (t) => {
  const w = makeWorld(t);
  const migrate = (...args: string[]) => {
    const env = { ...process.env, BRAIN_HOME: w.root, BRAIN_CONFIG: TEST_CONFIG };
    return spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", BIN, "migrate", "--all", ...args], { env, encoding: "utf8" });
  };
  assert.equal(migrate().status, 0);
  assert.equal(w.git("status", "--porcelain"), "");
  const first = migrate("--write");
  assert.equal(first.status, 0, `${first.stdout}\n${first.stderr}`);
  assert.doesNotMatch(first.stdout, /BRAIN_CONFIG|\.config/);
  w.git("add", "-A");
  w.git("commit", "-q", "-m", "changed");
  assert.equal(migrate("--write").status, 0);
  assert.equal(w.git("status", "--porcelain"), "");
});
