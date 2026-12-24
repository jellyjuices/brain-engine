import { type TestContext, test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fillJob } from "../src/core/job-template.ts";
import { switchTo } from "../src/update/install.ts";
import { installJobFiles, reloadUpdateJob } from "../src/update/job-files.ts";
import { makeJob } from "../src/update/job.ts";
import { saveRun } from "../src/update/run-state.ts";
import { runUpdate, runWaiting } from "../src/update/update.ts";
import { REPO } from "./fixture.ts";
import { bad, makeArchive, NEW, OLD, ok, writeRelease } from "./update-fake.ts";
import { INSTALLED, JOB_VALUES, makeWorld, type World } from "./update-world.ts";

const TEMPLATES = join(REPO, "..", "ops", "launchd");
const PULL = "com.brain.pull";
const TUNNEL = "com.brain.tunnel";
const UPDATE = "com.brain.update";
const ALL = [...INSTALLED, TUNNEL, UPDATE].sort();
const CHANGED = "<!-- changed --><key>Nice</key><integer>5</integer>\n</dict>\n</plist>";

type Change = (text: string) => string;

const addKey: Change = (text) => text.replace("</dict>\n</plist>", CHANGED);

function writeTemplates(dir: string, changes: Record<string, Change> = {}): void {
  const folder = join(dir, "ops", "launchd");
  cpSync(TEMPLATES, folder, { recursive: true });
  for (const [label, change] of Object.entries(changes)) {
    const file = join(folder, `${label}.plist`);
    writeFileSync(file, change(readFileSync(file, "utf8")));
  }
}

interface JobWorld extends World {
  text: (label: string) => string;
  before: (label: string) => string;
  read: Map<string, string>;
  newDir: () => string;
}

function jobWorld(t: TestContext, changes: Record<string, Change>, installed = ALL): JobWorld {
  const archive = makeArchive((dir) => (writeTemplates(dir, changes), ["."]));
  const w = makeWorld(t, archive);
  const read = new Map<string, string>();
  const text = (label: string) => readFileSync(join(w.agentsDir, `${label}.plist`), "utf8");
  const before = (label: string) => fillJob(readFileSync(join(TEMPLATES, `${label}.plist`), "utf8"), JOB_VALUES);
  writeTemplates(join(w.base, "releases", OLD));
  for (const label of INSTALLED) rmSync(join(w.agentsDir, `${label}.plist`));
  for (const label of installed) writeFileSync(join(w.agentsDir, `${label}.plist`), before(label));
  w.loaded.clear();
  for (const label of installed) w.loaded.add(label);
  const launchctl = w.fake.answers.launchctl;
  w.fake.answers.launchctl = (args) => {
    const label = args.at(-1)!.split("/").pop()!.replace(".plist", "");
    if (args[0] === "bootstrap") read.set(label, text(label));
    return launchctl(args);
  };
  const newDir = () => {
    const dir = join(w.base, "releases", NEW);
    writeRelease(dir, NEW);
    writeTemplates(dir, changes);
    return dir;
  };
  return { ...w, text, before, read, newDir };
}

const run = (w: World) => runUpdate(w.root, NEW, w.opts);
const bootouts = (w: World, label: string) => w.fake.calls.filter((c) => c.startsWith("launchctl bootout") && c.endsWith(label)).length;
const oldFiles = (w: World) => existsSync(join(w.root, ".brain", "update-jobs", NEW));

test("an update installs a changed job file with the paths of the old one, and loads it", async (t) => {
  const w = jobWorld(t, { [PULL]: addKey, [TUNNEL]: addKey, "com.brain.serve": addKey });
  assert.equal((await run(w)).state, "done");
  for (const label of [PULL, TUNNEL, "com.brain.serve"]) {
    assert.equal(w.text(label), addKey(w.before(label)));
    assert.equal(w.read.get(label), w.text(label));
  }
  assert.deepEqual([...w.loaded].sort(), ALL);
  assert.equal(oldFiles(w), false);
});

test("a job file that did not change stays as it is, and its job is not loaded again", async (t) => {
  const w = jobWorld(t, { [PULL]: addKey, [TUNNEL]: (text) => text.replace("<!-- Template.", "<!-- New words.") });
  assert.equal((await run(w)).state, "done");
  assert.equal(w.text(TUNNEL), w.before(TUNNEL));
  assert.deepEqual([bootouts(w, TUNNEL), w.read.has(TUNNEL)], [0, false]);
});

test("a job that is not installed does not come with an update", async (t) => {
  const w = jobWorld(t, { [PULL]: addKey, [TUNNEL]: addKey }, INSTALLED.filter((label) => label !== PULL));
  assert.equal((await run(w)).state, "done");
  assert.deepEqual(readdirSync(w.agentsDir).filter((name) => /pull|tunnel/.test(name)), []);
  assert.ok(!w.fake.calls.some((c) => /pull|tunnel/.test(c)));
});

test("a computer with no job files has nothing to install", async (t) => {
  const w = jobWorld(t, { [PULL]: addKey }, []);
  await installJobFiles(makeJob(w.root, NEW, w.opts), w.newDir());
  assert.deepEqual(w.fake.calls, []);
  assert.deepEqual(w.fake.logged, []);
});

test("a roll back puts the old job files back and loads them", async (t) => {
  const changes = Object.fromEntries(ALL.map((label) => [label, addKey]));
  const w = jobWorld(t, changes);
  w.broken.add(NEW);
  assert.equal((await run(w)).reason, "The new version did not start.");
  assert.deepEqual(ALL.map(w.text), ALL.map(w.before));
  const loadedAgain = ALL.filter((label) => label !== UPDATE);
  assert.deepEqual(loadedAgain.map((label) => w.read.get(label)), loadedAgain.map(w.before));
  assert.deepEqual([...w.loaded].sort(), ALL);
  assert.equal(oldFiles(w), false);
});

test("a changed job that launchd refuses takes the old version back and says why", async (t) => {
  const w = jobWorld(t, { [TUNNEL]: addKey });
  const launchctl = w.fake.answers.launchctl;
  w.fake.answers.launchctl = (args) => (args[0] === "bootstrap" && args[2].includes(TUNNEL) && w.text(TUNNEL).includes("Nice") ? bad("Bootstrap failed: 5") : launchctl(args));
  const done = await run(w);
  assert.deepEqual([done.state, done.reason], ["failed", "A background job of the new version did not start."]);
  assert.equal(w.text(TUNNEL), w.before(TUNNEL));
  assert.deepEqual([...w.loaded].sort(), ALL);
});

test("the update never stops its own job, and the daily check loads the new file later", async (t) => {
  const w = jobWorld(t, { [UPDATE]: addKey });
  assert.equal((await run(w)).state, "done");
  assert.equal(w.text(UPDATE), addKey(w.before(UPDATE)));
  assert.equal(bootouts(w, UPDATE), 0);

  const job = makeJob(w.root, "", w.opts);
  await reloadUpdateJob(job);
  assert.equal(w.read.get(UPDATE), w.text(UPDATE));
  assert.ok(w.loaded.has(UPDATE));
  await reloadUpdateJob(job);
  assert.equal(bootouts(w, UPDATE), 1);
});

test("the daily check does not load the update job again while an update runs", async (t) => {
  const w = jobWorld(t, { [UPDATE]: addKey });
  await installJobFiles(makeJob(w.root, NEW, w.opts), w.newDir());
  saveRun(w.root, { to: NEW, step: "download", state: "running", waiting: true });
  await reloadUpdateJob(makeJob(w.root, "", w.opts));
  assert.equal(bootouts(w, UPDATE), 0);
});

test("a run that died before the switch gets its old job files back, and every job loads", async (t) => {
  const w = jobWorld(t, { [PULL]: addKey, [TUNNEL]: addKey, "com.brain.serve": addKey });
  await installJobFiles(makeJob(w.root, NEW, w.opts), w.newDir());
  assert.match(w.text(TUNNEL), /Nice/);
  saveRun(w.root, { to: NEW, step: "migrate", state: "running" });
  await runWaiting(w.root, w.opts);
  assert.equal(w.saved().state, "failed");
  assert.deepEqual(ALL.map(w.text), ALL.map(w.before));
  assert.deepEqual([...w.loaded].sort(), ALL);
  assert.equal(oldFiles(w), false);
});

test("a run that died after the switch keeps the new job files", async (t) => {
  const w = jobWorld(t, { [TUNNEL]: addKey });
  const engine = w.newDir();
  await installJobFiles(makeJob(w.root, NEW, w.opts), engine);
  switchTo(w.base, NEW);
  saveRun(w.root, { to: NEW, step: "restart", state: "running" });
  await runWaiting(w.root, { ...w.opts, engine });
  assert.equal(w.saved().state, "appFailed");
  assert.equal(w.text(TUNNEL), addKey(w.before(TUNNEL)));
  assert.deepEqual([...w.loaded].sort(), ALL);
  assert.equal(oldFiles(w), false);
});

test("a template that needs a path this version does not know leaves the old file, and the log says so", async (t) => {
  const w = jobWorld(t, { [PULL]: (text) => text.replace("<string>pull</string>", "<string>__PORT__</string>") });
  assert.equal((await run(w)).state, "done");
  assert.equal(w.text(PULL), w.before(PULL));
  assert.match(w.fake.logged.join("\n"), /com\.brain\.pull stays as it is\. No value for PORT/);
});

test("a changed template replaces a file that was changed by hand, with the paths of the other jobs", async (t) => {
  const w = jobWorld(t, { [PULL]: addKey });
  writeFileSync(join(w.agentsDir, `${PULL}.plist`), w.before(PULL).replace("300", "60"));
  assert.equal((await run(w)).state, "done");
  assert.equal(w.text(PULL), addKey(w.before(PULL)));
});

test("a job that never ends does not stop the way back of its file", async (t) => {
  const w = jobWorld(t, { [PULL]: addKey });
  await installJobFiles(makeJob(w.root, NEW, w.opts), w.newDir());
  w.loaded.add(PULL);
  const launchctl = w.fake.answers.launchctl;
  w.fake.answers.launchctl = (args) => (args[0] === "print" && args[1].endsWith(PULL) ? ok("\tstate = running\n") : launchctl(args));
  saveRun(w.root, { to: NEW, step: "migrate", state: "running" });
  await runWaiting(w.root, w.opts);
  assert.equal(w.text(PULL), w.before(PULL));
  assert.match(w.fake.logged.join("\n"), /com\.brain\.pull did not stop/);
});
