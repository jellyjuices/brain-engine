import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { controlJob, type RunCommand, scriptRunsJob } from "../src/core/job-control.ts";
import { hasJobFile, loadJob, startService, stopService, type Run, unloadJob } from "../src/interface/service.ts";

const SCRIPT = "/home/sample/brain-jobs.sh";

function fakeHome(running: string[] = [], inLaunchd: string[] = []) {
  const calls: string[] = [];
  const launchd = new Set(inLaunchd);
  const states = new Map(["serve", "tunnel", "pull"].map((n) => [n, running.includes(n) ? "running" : "waiting"]));
  const launchctl = ([verb, target]: string[]) => {
    const label = target.split("/").pop()!;
    if (verb === "bootout") launchd.delete(label);
    return { ok: verb !== "print" || launchd.has(label), out: "" };
  };
  const script = ([verb, name]: string[]) => {
    if (verb === "jobs") return { ok: true, out: [...states.keys()].join("\n") };
    if (verb === "stop") states.set(name, "off");
    if (verb === "start") states.set(name, "running");
    return { ok: true, out: verb === "state" ? states.get(name)! : "" };
  };
  const run: RunCommand = (cmd, args) => {
    calls.push([cmd, ...args].join(" "));
    return cmd === "launchctl" ? launchctl(args) : script(args);
  };
  const job: Run = (args) => controlJob(args, run, SCRIPT);
  return { run, job, calls, states, launchd };
}

const base = { uid: 501, sleep: async () => {} };

test("with no script, every job call goes to launchctl", () => {
  const h = fakeHome();
  controlJob(["print", "gui/501/com.brain.serve"], h.run, "");
  assert.deepEqual(h.calls, ["launchctl print gui/501/com.brain.serve"]);
  assert.equal(scriptRunsJob("com.brain.serve", h.run, ""), false);
});

test("a job that the script does not list stays on launchctl", () => {
  const h = fakeHome();
  h.job(["bootout", "gui/501/com.brain.daily"]);
  assert.deepEqual(h.calls, [`${SCRIPT} jobs`, "launchctl bootout gui/501/com.brain.daily"]);
});

test("kill stops the server and the tunnel through the script", async () => {
  const h = fakeHome(["serve", "tunnel"]);
  assert.equal((await stopService({ ...base, run: h.job })).ok, true);
  assert.deepEqual([h.states.get("serve"), h.states.get("tunnel"), h.states.get("pull")], ["off", "off", "waiting"]);
});

test("kill also stops a copy that launchd still runs", async () => {
  const h = fakeHome(["serve"], ["com.brain.serve", "com.brain.tunnel"]);
  assert.equal((await stopService({ ...base, run: h.job })).ok, true);
  assert.equal(h.launchd.size, 0);
});

test("kill never says off when the script does not stop the job or does not answer", async () => {
  const stuck = fakeHome(["serve"]);
  const noStop: RunCommand = (cmd, args) => (args[0] === "stop" ? { ok: false, out: "" } : stuck.run(cmd, args));
  const noAnswer: RunCommand = () => ({ ok: false, out: "" });
  const silent: RunCommand = (cmd, args) => (args[0] === "state" ? { ok: true, out: "" } : stuck.run(cmd, args));
  for (const answer of [noStop, noAnswer, silent]) {
    const r = await stopService({ ...base, run: (args) => controlJob(args, answer, SCRIPT) });
    assert.equal(r.ok, false);
    assert.match(r.lines[0], /still stopping/);
  }
});

test("serve needs no launchd file for a job that the script runs", async () => {
  const h = fakeHome(["serve", "tunnel"]);
  await stopService({ ...base, run: h.job });
  h.calls.length = 0;
  const r = await startService({ ...base, run: h.job, isScripted: (label) => scriptRunsJob(label, h.run, SCRIPT), health: async () => true });
  assert.deepEqual(r.lines, ["Device access is on."]);
  assert.deepEqual([h.states.get("serve"), h.states.get("tunnel")], ["running", "running"]);
  assert.deepEqual(h.calls.filter((c) => /^launchctl (bootstrap|enable)/.test(c)), []);
});

test("an old launchd file of a job that the script runs does not count as its job file", () => {
  const agentsDir = mkdtempSync(join(tmpdir(), "brain-agents-"));
  writeFileSync(join(agentsDir, "com.brain.pull.plist"), "<plist/>");
  const answers = ["com.brain.pull", "com.brain.daily"].map((label) => [hasJobFile(label, { agentsDir }), hasJobFile(label, { agentsDir, isScripted: () => true })]);
  assert.deepEqual(answers, [[true, false], [false, false]]);
});

test("the pull job is held by bootout and comes back with bootstrap", () => {
  const h = fakeHome();
  const loaded = () => h.job(["print", "gui/501/com.brain.pull"]).ok;
  assert.equal(loaded(), true);
  h.job(["bootout", "gui/501/com.brain.pull"]);
  assert.equal(loaded(), false);
  h.job(["bootstrap", "gui/501", "/agents/com.brain.pull.plist"]);
  assert.equal(loaded(), true);
});

test("a job that was stopped starts again when the script does not know its state", async () => {
  const h = fakeHome(["serve", "tunnel"]);
  const noState: RunCommand = (cmd, args) => (args[0] === "state" ? { ok: false, out: "" } : h.run(cmd, args));
  const deps = { ...base, run: ((args) => controlJob(args, noState, SCRIPT)) as Run, isScripted: () => true, health: async () => true };
  await stopService(deps);
  assert.equal(await unloadJob("com.brain.pull", deps), false);
  assert.deepEqual([...h.states.values()], ["off", "off", "off"]);
  assert.equal(await loadJob("com.brain.pull", deps), true);
  assert.deepEqual((await startService(deps)).lines, ["Device access is on."]);
  assert.deepEqual([...h.states.values()], ["running", "running", "running"]);
});

test("a pull that runs now says so, so an update can wait for it", () => {
  const h = fakeHome(["pull"]);
  assert.match(h.job(["print", "gui/501/com.brain.pull"]).out, /^\s*state = running$/m);
});

test("a real script file is called with the verb and the short job name", () => {
  const file = join(mkdtempSync(join(tmpdir(), "brain jobs ")), "jobs.sh");
  writeFileSync(file, '#!/bin/sh\n[ "$1" = jobs ] && echo "serve tunnel" && exit 0\necho "$1-$2"\n');
  chmodSync(file, 0o755);
  assert.equal(controlJob(["bootstrap", "gui/501", "/agents/com.brain.tunnel.plist"], undefined, file).out, "start-tunnel");
});
