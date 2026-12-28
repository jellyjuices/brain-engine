import { engineLayout } from "../core/engine-layout.ts";
import { checkForUpdate, readUpdate } from "../core/update.ts";
import { NothingNew, runUpdate, type UpdateSetting } from "../core/update-start.ts";
import { savedRun } from "../core/update-state.ts";
import { realSystem, UpdateError } from "../core/update-system.ts";
import type { UpdateStepId, UpdateStepState } from "./api-types.ts";
import { type CliContext, fail, out } from "./cli-shared.ts";

const STEP_WORDS: Record<UpdateStepId, string> = {
  download: "Download the new version and check it",
  install: "Install it beside the old one",
  switch: "Switch to the new version",
  migrate: "Make the brain folder ready",
  restart: "Restart the server",
  health: "Check that the new version answers",
  redeploy: "Put the new app online for your devices",
  tidy: "Delete old versions",
};

const LOG_END = 4000;

function sayStep(id: UpdateStepId, state: UpdateStepState): void {
  out(state === "working" ? `${STEP_WORDS[id]} ...` : `  ${state}`);
}

async function look(c: CliContext, get: typeof fetch): Promise<number> {
  const state = await checkForUpdate(c.root, get);
  if (state) c.report(state, `Latest release: ${state.latest}. This engine: ${state.current}.`);
  return 0;
}

function explain(err: unknown): number {
  if (!(err instanceof UpdateError)) throw err;
  if (!(err instanceof NothingNew)) return fail(err.message);
  out(err.message);
  return 0;
}

export async function runUpdateCommand(c: CliContext, get: typeof fetch, own: Partial<UpdateSetting> = {}): Promise<number> {
  if (c.flags.check) return look(c, get);
  const setting = { brain: c.root, layout: engineLayout(), system: realSystem(), ...own };
  try {
    const startedFromApp = savedRun(c.root)?.state === "waiting";
    if (setting.layout.kind === "release" && !startedFromApp) await checkForUpdate(c.root, get);
    const { run, failure } = await runUpdate(setting, readUpdate(c.root)?.latest, c.flags.json ? undefined : sayStep);
    if (failure) process.stderr.write(`${String(failure.cause).slice(-LOG_END)}\n`);
    if (c.flags.json) c.json(run);
    else if (!failure) out(`Version ${run.version} is ready.`);
    return failure ? fail(failure.message) : 0;
  } catch (err) {
    return explain(err);
  }
}
