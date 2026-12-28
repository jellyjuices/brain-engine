import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { currentVersion, installedVersions, pointCurrent } from "../src/core/engine-layout.ts";
import { runSteps, type UpdateJob } from "../src/core/update-run.ts";
import { fakeDownloads, fakeSystem, installVersion, packRelease, releaseInstall, REPO_NAME, servedByCurrent } from "./update-fake.ts";

const FROM = "0.2.0";
const VERSION = "0.3.0";
const OLD = "2026-01-01-config.ts";
const NEW = "2026-02-01-new-fields.ts";
const SERVE_RESTART = /^launchctl kickstart -k gui\/\d+\/com\.brain\.serve$/;

function setting(answers: Parameters<typeof fakeSystem>[1] = {}, { broken = [] as string[], migrations = [OLD] } = {}) {
  const root = releaseInstall(FROM, [OLD]);
  installVersion(root, "0.1.0");
  const { calls, system } = fakeSystem(fakeDownloads(packRelease(VERSION, { migrations })).get, answers);
  system.servedVersion = servedByCurrent(root, broken);
  const job: UpdateJob = { root, repo: REPO_NAME, version: VERSION, from: FROM, brain: "/notes/my brain" };
  const states: Record<string, string> = {};
  const run = () => runSteps(system, job, (id, state) => (states[id] = state));
  return { root, calls, states, run };
}

const restarts = (calls: { line: string }[]) => calls.filter((call) => SERVE_RESTART.test(call.line)).length;

test("an update switches to the new version, restarts the server and keeps the last two versions", async () => {
  const s = setting();

  const failure = await s.run();

  assert.equal(failure, undefined);
  assert.equal(currentVersion(s.root), VERSION);
  assert.deepEqual(installedVersions(s.root), [VERSION, FROM]);
  assert.equal(restarts(s.calls), 1);
  assert.deepEqual(s.states, { download: "done", install: "done", switch: "done", migrate: "skipped", restart: "done", health: "done", redeploy: "skipped", tidy: "done" });
});

test("an update runs only the migrations the old version did not have, with the new version's code", async () => {
  const s = setting({}, { migrations: [OLD, NEW] });

  await s.run();

  const ran = s.calls.filter((call) => call.line.includes(" migrate "));
  const command = join(s.root, "releases", VERSION, "engine", "bin", "brain.ts");
  assert.deepEqual(ran.map((call) => call.line), [`/opt/node/bin/node --disable-warning=ExperimentalWarning ${command} migrate new-fields --write`]);
  assert.equal(ran[0].env?.BRAIN_HOME, "/notes/my brain");
  assert.equal(s.states.migrate, "done");
});

const no = { ok: false, out: "exit 1" };

const AFTER_SWITCH = {
  "a migration that fails": { answers: { " migrate ": no }, broken: [], step: "migrate", reason: /^The brain folder could not be made ready for the new version\. Version 0\.2\.0 is back\.$/ },
  "a new version that never answers": { answers: {}, broken: [VERSION], step: "health", reason: /^The new version did not answer after the restart\. Version 0\.2\.0 is back\.$/ },
};

Object.entries(AFTER_SWITCH).forEach(([name, { answers, broken, step, reason }]) => {
  test(`${name} puts the old version back, restarts it and deletes the new one`, async () => {
    const s = setting(answers, { broken, migrations: [OLD, NEW] });

    const failure = await s.run();

    assert.match(failure!.message, reason);
    assert.equal(currentVersion(s.root), FROM);
    assert.deepEqual(installedVersions(s.root), [FROM, "0.1.0"]);
    assert.match(s.calls.at(-1)!.line, SERVE_RESTART);
    assert.equal(s.states[step], "failed");
    assert.equal(s.states.tidy, undefined);
  });
});

test("a restart that fails puts the old version back", async () => {
  const s = setting({ "kickstart -k": no });

  const failure = await s.run();

  assert.match(failure!.message, /could not be restarted.*Version 0\.2\.0 is back, but it does not answer\. Run brain serve/);
  assert.equal(currentVersion(s.root), FROM);
  assert.deepEqual(installedVersions(s.root), [FROM, "0.1.0"]);
});

test("a failure before the switch leaves the running version and the server alone", async () => {
  const s = setting({ "npm ci": no });

  const failure = await s.run();

  assert.match(failure!.message, /packages could not be installed.*Version 0\.2\.0 still runs\.$/);
  assert.equal(currentVersion(s.root), FROM);
  assert.deepEqual(installedVersions(s.root), [FROM, "0.1.0"]);
  assert.equal(restarts(s.calls), 0);
});

test("a run that stopped after the switch goes on from there and downloads nothing", async () => {
  const s = setting({ "npm ci": no, "tar ": no });
  installVersion(s.root, VERSION, [OLD, NEW]);
  pointCurrent(s.root, VERSION);

  const failure = await s.run();

  assert.equal(failure, undefined);
  assert.equal(currentVersion(s.root), VERSION);
  assert.deepEqual([s.states.download, s.states.install, s.states.switch, s.states.migrate], ["skipped", "skipped", "skipped", "done"]);
});
