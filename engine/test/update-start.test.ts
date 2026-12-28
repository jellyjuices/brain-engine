import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { currentVersion, type EngineLayout, pointCurrent } from "../src/core/engine-layout.ts";
import { lockUpdate, savedRun, saveRun } from "../src/core/update-state.ts";
import { waitingSteps } from "../src/core/update-run.ts";
import type { UpdateRun } from "../src/interface/api-types.ts";
import type { CliContext } from "../src/interface/cli-shared.ts";
import { runUpdateCommand } from "../src/interface/cli-update.ts";
import { startUpdateRoute, updateRoute } from "../src/interface/routes/update.ts";
import type { Ctx } from "../src/interface/server-context.ts";
import { makeBrain, TEST_CONFIG } from "./fixture.ts";
import { fakeDownloads, fakeSystem, installVersion, packRelease, releaseInstall, servedByCurrent } from "./update-fake.ts";

const FROM = "0.1.0";
const VERSION = "0.2.0";
const no = { ok: false, out: "exit 1" };
const WEB_ENV = join(TEST_CONFIG, "web.env");

type Answers = Parameters<typeof fakeSystem>[1];

function world(t: TestContext, { answers = {} as Answers, latest = VERSION, web = "", kind = "release" as EngineLayout["kind"] } = {}) {
  writeFileSync(join(TEST_CONFIG, "env"), "BRAIN_UPDATES_FROM=example-owner/example-repo\n");
  writeFileSync(WEB_ENV, web);
  const brain = makeBrain();
  mkdirSync(join(brain, ".brain"));
  writeFileSync(join(brain, ".brain", "update.json"), JSON.stringify({ current: FROM, latest, notes: "", checked: "2026-01-01T00:00:00.000Z", etag: "" }));
  const engine = releaseInstall(FROM);
  const { calls, system } = fakeSystem(fakeDownloads(packRelease(VERSION)).get, answers);
  system.servedVersion = servedByCurrent(engine);
  const own = { layout: { kind, root: engine }, system };
  const brainUpdate = async () => {
    const mocks = [process.stdout, process.stderr].map((stream) => t.mock.method(stream, "write"));
    const offline = (async () => new Response("", { status: 500 })) as unknown as typeof fetch;
    const code = await runUpdateCommand({ root: brain, flags: {} } as unknown as CliContext, offline, own);
    const said = mocks.flatMap((mock) => mock.mock.calls.map((call) => String(call.arguments[0]))).join("");
    mocks.forEach((mock) => mock.mock.restore());
    return { code, said };
  };
  const ctx = { root: brain } as Ctx;
  return { brain, engine, calls, brainUpdate, tap: () => startUpdateRoute(ctx, "", own), status: () => updateRoute(ctx, "", own.layout) };
}

const madeAt = (made: string, change: Partial<UpdateRun> = {}): UpdateRun => ({ version: VERSION, from: FROM, state: "waiting", made, steps: waitingSteps(), ...change });
const LONG_AGO = "2026-01-01T00:00:00.000Z";
const ran = (calls: { line: string }[], part: string) => calls.filter((call) => call.line.includes(part)).length;

test("a tap starts the update job once and answers with every step waiting", (t) => {
  const w = world(t);

  const answer = w.tap();

  assert.deepEqual([answer.run?.state, answer.run?.version, answer.run?.from], ["waiting", VERSION, FROM]);
  assert.deepEqual(answer.run?.steps.map((step) => step.id), ["download", "install", "switch", "migrate", "restart", "health", "redeploy", "tidy"]);
  assert.match(w.calls.at(-1)!.line, /^launchctl kickstart gui\/\d+\/com\.brain\.update$/);
  assert.equal(ran(w.calls, "npm"), 0);
});

test("a second tap is refused while the first update waits, and the job starts once", (t) => {
  const w = world(t);
  w.tap();

  assert.throws(w.tap, { status: 409, message: "An update is already running." });

  assert.equal(ran(w.calls, "kickstart"), 1);
});

test("a tap and the command are refused while another process updates", async (t) => {
  const w = world(t);
  saveRun(w.brain, madeAt(LONG_AGO, { state: "working" }));
  const unlock = lockUpdate(w.brain)!;
  t.after(unlock);

  assert.throws(w.tap, { status: 409, message: "An update is already running." });
  const command = await w.brainUpdate();

  assert.equal(command.code, 1);
  assert.match(command.said, /already running/);
  assert.equal(w.status().run?.state, "working");
  assert.equal(currentVersion(w.engine), FROM);
});

const BLOCKED = {
  checkout: /^This engine is a git checkout\. Update it with git\.$/,
  plain: /^This engine is a plain copy, so it cannot update itself\. Install it from a release\.$/,
} as const;

(["checkout", "plain"] as const).forEach((kind) => {
  test(`an engine that is a ${kind} is never updated, by a tap or by the command`, async (t) => {
    const w = world(t, { kind });

    assert.match(w.status().blocked!, BLOCKED[kind]);
    assert.throws(w.tap, { status: 409, message: BLOCKED[kind] });
    const command = await w.brainUpdate();

    assert.equal(command.code, 1);
    assert.equal(savedRun(w.brain), null);
    assert.deepEqual(w.calls.filter((call) => !call.line.includes("refuse-under-agent")), []);
  });
});

const REFUSED = {
  "the newest version": { setup: { latest: FROM }, reason: /This is the newest version: 0\.1\.0/ },
  "an older release": { setup: { latest: "0.0.9" }, reason: /This is the newest version/ },
  "device access that is off": { setup: { answers: { "com.brain.serve": no } }, reason: /Device access is off/ },
  "an update job that is not set up": { setup: { answers: { "com.brain.update": no } }, reason: /The update job is not set up/ },
};

Object.entries(REFUSED).forEach(([name, { setup, reason }]) => {
  test(`a tap with ${name} is refused and starts nothing`, (t) => {
    const w = world(t, setup);

    assert.throws(w.tap, { status: 409, message: reason });

    assert.equal(ran(w.calls, "kickstart"), 0);
    assert.equal(savedRun(w.brain), null);
  });
});

test("a job that does not start shows why, and a new tap is allowed", (t) => {
  const w = world(t, { answers: { kickstart: no } });

  assert.throws(w.tap, { status: 409, message: /did not start/ });

  assert.deepEqual([w.status().run?.state, w.status().run?.reason], ["failed", "The update did not start. Try again."]);
  assert.throws(w.tap, { message: /did not start/ });
});

test("the command takes up the tapped update, and the status shows each step", async (t) => {
  const w = world(t);
  w.tap();

  const command = await w.brainUpdate();

  assert.equal(command.code, 0, command.said);
  assert.match(command.said, /Version 0\.2\.0 is ready\./);
  assert.equal(currentVersion(w.engine), VERSION);
  const { run } = w.status();
  assert.equal(run?.state, "done");
  assert.ok(run?.finished);
  assert.deepEqual(run?.steps.map((step) => step.state), ["done", "done", "done", "skipped", "done", "done", "skipped", "done"]);
});

test("a second update to the same version changes nothing and is no error", async (t) => {
  const w = world(t);
  await w.brainUpdate();
  const before = w.calls.length;

  const again = await w.brainUpdate();

  assert.equal(again.code, 0);
  assert.match(again.said, /This is the newest version: 0\.2\.0/);
  assert.equal(ran(w.calls.slice(before), "npm"), 0);
});

test("with a Worker set up, the update runs the deploy script of the new version, without the brain folder in its environment", async (t) => {
  process.env.BRAIN_HOME = "/notes/real brain";
  t.after(() => delete process.env.BRAIN_HOME);
  const w = world(t, { web: "D1_ID=sample-id\n" });

  const command = await w.brainUpdate();

  const deploys = w.calls.filter((call) => call.line === "npm run deploy");
  assert.equal(command.code, 0, command.said);
  assert.deepEqual(deploys.map((call) => call.cwd), [join(w.engine, "releases", VERSION)]);
  assert.equal(deploys[0].env?.BRAIN_HOME, undefined);
});

test("a deploy that fails puts the old version back and says why", async (t) => {
  const w = world(t, { web: "D1_ID=sample-id\n", answers: { "npm run deploy": { ok: false, out: "not signed in" } } });

  const command = await w.brainUpdate();

  const { run } = w.status();
  assert.equal(command.code, 1);
  assert.match(command.said, /not signed in/);
  assert.equal(run?.state, "failed");
  assert.equal(run?.reason, "The app for your devices could not be put online. Version 0.1.0 is back.");
  assert.equal(currentVersion(w.engine), FROM);
  assert.equal(existsSync(join(w.engine, "releases", VERSION)), false);
});

test("an AI helper cannot run the update, and a tapped update shows the reason", async (t) => {
  const w = world(t, { answers: { "refuse-under-agent": no } });
  w.tap();

  const command = await w.brainUpdate();

  assert.equal(command.code, 1);
  assert.equal(ran(w.calls, "npm"), 0);
  assert.deepEqual([w.status().run?.state, w.status().run?.reason], ["failed", "An AI helper cannot update the engine. The owner does it."]);
});

test("a run that stopped shows as failed", (t) => {
  const w = world(t);
  const steps = waitingSteps().map((step) => (step.id === "download" ? { ...step, state: "working" as const } : step));
  saveRun(w.brain, madeAt(LONG_AGO, { state: "working", steps }));

  const { run } = w.status();

  assert.equal(run?.state, "failed");
  assert.match(run!.reason!, /stopped before it finished/);
  assert.equal(run?.steps[0].state, "failed");
});

test("a run that stopped after the switch can be started again and is finished", async (t) => {
  const w = world(t);
  installVersion(w.engine, VERSION);
  pointCurrent(w.engine, VERSION);
  saveRun(w.brain, madeAt(LONG_AGO, { state: "working" }));
  w.tap();

  const command = await w.brainUpdate();

  assert.equal(command.code, 0, command.said);
  assert.equal(w.status().run?.state, "done");
  assert.equal(ran(w.calls, "npm ci"), 0);
  assert.equal(ran(w.calls, "kickstart -k"), 1);
});
