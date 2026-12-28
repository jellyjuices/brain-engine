import { join } from "node:path";
import type { UpdateRun,UpdateStepId, UpdateStepState } from "../interface/api-types.ts";
import { currentVersion, type EngineLayout, installedVersions } from "./engine-layout.ts";
import { updateRepo } from "./update.ts";
import { launchdJob, runSteps, waitingSteps } from "./update-run.ts";
import { isActive, lockUpdate, savedRun, saveRun, shownRun } from "./update-state.ts";
import { UpdateError, type UpdateSystem } from "./update-system.ts";

export interface UpdateSetting {
  brain: string;
  layout: EngineLayout;
  system: UpdateSystem;
}

type Progress = (step: UpdateStepId, state: UpdateStepState) => void;

export class NothingNew extends UpdateError {}

const REFUSE_SCRIPT = join(import.meta.dirname, "..", "..", "..", "ops", "scripts", "refuse-under-agent.mjs");
const LOCK_WAIT_MS = 2000;
const RUNNING = "An update is already running.";

export const blockedReason = (layout: EngineLayout): string | null =>
  ({
    checkout: "This engine is a git checkout. Update it with git.",
    plain: "This engine is a plain copy, so it cannot update itself. Install it from a release.",
    release: null,
  })[layout.kind];

const isNewer =(version: string, than: string) => version.localeCompare(than, "en", { numeric: true }) > 0;

function unfinished(run: UpdateRun | null, layout: EngineLayout): run is UpdateRun {
  return !!run && isActive(run) && run.version === currentVersion(layout.root) && installedVersions(layout.root).includes(run.from);
}

function jobIsLoaded(system: UpdateSystem, name: string): boolean {
  return system.run("launchctl", ["print", launchdJob(name)]).ok;
}

function refuseUnderAgent(system: UpdateSystem): void {
  if (!system.run(system.node, [REFUSE_SCRIPT]).ok) throw new UpdateError("An AI helper cannot update the engine. The owner does it.");
}

function planRun({ layout, system }: UpdateSetting, last: UpdateRun | null, latest: string | undefined): UpdateRun {
  const blocked = blockedReason(layout);
  if (blocked) throw new UpdateError(blocked);
  if (!updateRepo()) throw new UpdateError("No update address is set. Run ops/setup.sh on the home server.");
  const from = currentVersion(layout.root);
  if (!from) throw new UpdateError("The version in use is not known. Run ops/setup.sh on the home server.");
  if (!jobIsLoaded(system, "serve")) throw new UpdateError("Device access is off. Run brain serve on the home server, then try again.");
  const fresh = { state: "waiting", made: new Date().toISOString(), steps: waitingSteps() } as const;
  if (unfinished(last, layout)) return { ...fresh, version: last.version, from: last.from };
  if (!latest) throw new UpdateError("No new version is known yet. Check for updates first.");
  if (!isNewer(latest, from)) throw new NothingNew(`This is the newest version: ${from}.`);
  return { ...fresh, version: latest, from };
}

export function startUpdate(setting: UpdateSetting, latest: string | undefined): UpdateRun {
  const { brain, system } = setting;
  if (isActive(shownRun(brain))) throw new UpdateError(RUNNING);
  const run = planRun(setting, savedRun(brain), latest);
  if (!jobIsLoaded(system, "update")) throw new UpdateError("The update job is not set up. Run ops/setup.sh on the home server.");
  saveRun(brain, run);
  if (system.run("launchctl", ["kickstart", launchdJob("update")]).ok) return run;
  const reason = "The update did not start. Try again.";
  saveRun(brain, { ...run, state: "failed", finished: new Date().toISOString(), reason });
  throw new UpdateError(reason);
}

function keep(brain: string, run: UpdateRun): void {
  try {
    saveRun(brain, run);
  } catch {}
}

async function follow(setting: UpdateSetting, planned: UpdateRun, progress: Progress): Promise<{ run: UpdateRun; failure?: UpdateError }> {
  const { brain, layout, system } = setting;
  let run: UpdateRun = { ...planned, state: "working" };
  keep(brain, run);
  const failure = await runSteps(system, { root: layout.root, repo: updateRepo()!, version: run.version, from: run.from, brain }, (id, state) => {
    run = { ...run, steps: run.steps.map((step) => (step.id === id ? { id, state } : step)) };
    keep(brain, run);
    progress(id, state);
  });
  run = { ...run, state: failure ? "failed" : "done", finished: new Date().toISOString(), ...(failure && { reason: failure.message }) };
  keep(brain, run);
  return { run, failure };
}

export async function runUpdate(setting: UpdateSetting, latest: string | undefined, progress: Progress = () => {}) {
  const { brain } = setting;
  const unlock = lockUpdate(brain, LOCK_WAIT_MS);
  if (!unlock) throw new UpdateError(RUNNING);
  try {
    const last = savedRun(brain);
    try {
      refuseUnderAgent(setting.system);
      return await follow(setting, planRun(setting, last, latest), progress);
    } catch (err) {
      if (last?.state === "waiting") keep(brain, { ...last, state: "failed", finished: new Date().toISOString(), reason: (err as Error).message });
      throw err;
    }
  } finally {
    unlock();
  }
}
