import { join } from "node:path";
import type { UpdateRun, UpdateStatus } from "./api-types-update.ts";
import { ENGINE_ROOT } from "../core/engine.ts";
import { checkUpdate, readUpdate } from "../core/updates.ts";
import { reloadUpdateJob } from "../update/job-files.ts";
import { type JobOptions, makeJob, mustBeRelease } from "../update/job.ts";
import { OUTSIDE } from "../update/outside.ts";
import { runUpdate, runWaiting } from "../update/update.ts";
import { type CliContext, fail } from "./cli-shared.ts";

const summary = (s: UpdateStatus) => (s.ready ? `Update ready: ${s.latest}` : `No update. This is version ${s.current}.`);

async function check(c: CliContext): Promise<number> {
  await reloadUpdateJob(makeJob(c.root, ""));
  const result = await checkUpdate(c.root);
  if (result === "failed") return fail("The update check did not work. It runs again tomorrow.");
  const status = readUpdate(c.root);
  c.report(status, result === "no-feed" ? "No release address is set. Run ops/setup.sh." : summary(status));
  return 0;
}

function outliveSignals(): void {
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) process.on(signal, () => OUTSIDE.log(`${signal} came during an update`));
}

function tell(c: CliContext, run: UpdateRun): number {
  if (run.state === "failed") return fail(`The old version is back. ${run.reason}`);
  if (run.state === "appFailed") return fail(`The home server is on ${run.to}. ${run.reason}`);
  c.report(run, `Updated to ${run.to}.`);
  return 0;
}

export async function runAsked(c: CliContext, opts: JobOptions = {}): Promise<number> {
  try {
    const run = await runWaiting(c.root, opts);
    if (run) tell(c, run);
  } catch (err) {
    fail((err as Error).message);
  }
  return 0;
}

async function runNow(c: CliContext): Promise<number> {
  mustBeRelease({ root: c.root, engine: ENGINE_ROOT });
  const status = readUpdate(c.root);
  if (!status.ready) {
    c.report(status, summary(status));
    return 0;
  }
  const owner = OUTSIDE.run(process.execPath, [join(ENGINE_ROOT, "ops", "scripts", "refuse-under-agent.mjs")]);
  if (!owner.ok) return fail(owner.out.trim());
  return tell(c, await runUpdate(c.root, status.latest!));
}

export async function updateCommand(c: CliContext): Promise<number> {
  if (c.flags.check) return check(c);
  outliveSignals();
  try {
    return await (c.flags.run ? runAsked(c) : runNow(c));
  } catch (err) {
    return fail((err as Error).message);
  }
}
