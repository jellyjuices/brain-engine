import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { controlJob, type RunCommand } from "../src/core/job-control.ts";
import { startService, stopService, type Run } from "../src/interface/service.ts";

const PITCHFORK = "/bin/pitchfork";
const NAMES = ["brain-serve", "brain-tunnel", "brain-pull"];

function fakeHome(running: string[] = [], inLaunchd: string[] = []) {
  const calls: string[] = [];
  const launchd = new Set(inLaunchd);
  const daemons = new Map(NAMES.map((n) => [n, { up: running.includes(n), disabled: false }]));
  const listed = () => [...daemons].map(([n, d]) => ({ id: `global/${n}`, status: d.up ? "running" : "stopped", disabled: d.disabled, pid: d.up ? 9 : null }));
  const run: RunCommand = (cmd, args) => {
    calls.push([cmd, ...args].join(" "));
    const label = args.at(-1)!.split("/").pop()!;
    if (cmd === "launchctl") {
      if (args[0] === "bootout") launchd.delete(label);
      return { ok: args[0] !== "print" || launchd.has(label), out: "" };
    }
    if (args[0] === "list") return { ok: true, out: JSON.stringify(listed()) };
    const daemon = daemons.get(args[1])!;
    if (args[0] === "stop") daemon.up = false;
    if (args[0] === "start" && !daemon.disabled) daemon.up = true;
    if (args[0] === "disable") daemon.disabled = true;
    if (args[0] === "enable") daemon.disabled = false;
    return { ok: true, out: "" };
  };
  const job: Run = (args) => controlJob(args, run, PITCHFORK);
  return { run, job, calls, daemons, launchd };
}

function agents() {
  const dir = mkdtempSync(join(tmpdir(), "brain-agents-"));
  for (const j of ["com.brain.serve", "com.brain.tunnel"]) writeFileSync(join(dir, `${j}.plist`), "<plist/>");
  return dir;
}

const base = { uid: 501, sleep: async () => {} };

test("with no Pitchfork setting, every job call goes to launchctl", () => {
  const h = fakeHome();
  controlJob(["print", "gui/501/com.brain.serve"], h.run, "");
  assert.deepEqual(h.calls, ["launchctl print gui/501/com.brain.serve"]);
});

test("a job that Pitchfork does not run stays on launchctl", () => {
  const h = fakeHome();
  h.job(["bootout", "gui/501/com.brain.daily"]);
  assert.deepEqual(h.calls, ["launchctl bootout gui/501/com.brain.daily"]);
});

test("kill stops and disables the server and the tunnel in Pitchfork", async () => {
  const h = fakeHome(["brain-serve", "brain-tunnel"]);
  const r = await stopService({ ...base, run: h.job });
  assert.equal(r.ok, true);
  assert.deepEqual([h.daemons.get("brain-serve"), h.daemons.get("brain-tunnel")], [{ up: false, disabled: true }, { up: false, disabled: true }]);
});

test("kill also stops a copy that launchd still runs", async () => {
  const h = fakeHome(["brain-serve"], ["com.brain.serve", "com.brain.tunnel"]);
  assert.equal((await stopService({ ...base, run: h.job })).ok, true);
  assert.equal(h.launchd.size, 0);
});

test("kill never says off when Pitchfork does not stop the job or does not answer", async () => {
  const stuck = fakeHome(["brain-serve"]);
  const deaf = (answer: RunCommand): Run => (args) => controlJob(args, answer, PITCHFORK);
  const noStop: RunCommand = (cmd, args) => (args[0] === "stop" ? { ok: false, out: "" } : stuck.run(cmd, args));
  const noAnswer: RunCommand = (cmd) => ({ ok: false, out: cmd === PITCHFORK ? "no supervisor" : "" });
  for (const answer of [noStop, noAnswer]) {
    const r = await stopService({ ...base, run: deaf(answer) });
    assert.equal(r.ok, false);
    assert.match(r.lines[0], /still stopping/);
  }
});

test("serve after kill starts both jobs again in Pitchfork and not in launchd", async () => {
  const h = fakeHome(["brain-serve", "brain-tunnel"]);
  await stopService({ ...base, run: h.job });
  h.calls.length = 0;
  const r = await startService({ ...base, run: h.job, agentsDir: agents(), health: async () => true });
  assert.deepEqual(r.lines, ["Device access is on."]);
  assert.equal(h.daemons.get("brain-serve")!.up && h.daemons.get("brain-tunnel")!.up, true);
  assert.deepEqual(h.calls.filter((c) => /^launchctl (bootstrap|enable)/.test(c)), []);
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

test("a pull that runs now says so, so an update can wait for it", () => {
  const h = fakeHome(["brain-pull"]);
  assert.match(h.job(["print", "gui/501/com.brain.pull"]).out, /^\s*state = running$/m);
});
