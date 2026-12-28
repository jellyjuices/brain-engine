import { scriptRunsJob } from "../../core/job-control.ts";
import { type Storage, storageOf } from "../../core/storage.ts";
import { isLive } from "../../update/run-state.ts";
import { BUSY } from "../../update/update.ts";
import { HttpError } from "../server-auth.ts";
import type { Ctx } from "../server-context.ts";

const NO_RESTART = "Your home server does not start Brain again by itself, so it cannot restart from here.";
const SCRIPT_RUNS_BRAIN = "Your own service script runs Brain, so it cannot restart from here. Restart Brain with that script on your home server.";

export const storageRoute = (c: Ctx): Promise<Storage> => storageOf(c.root);

export function restartRoute(c: Ctx): { restarting: true } {
  if (scriptRunsJob("com.brain.serve")) throw new HttpError(409, SCRIPT_RUNS_BRAIN);
  if (!c.stopAfterAnswer) throw new HttpError(409, NO_RESTART);
  if (isLive(c.root)) throw new HttpError(409, BUSY);
  c.stopAfterAnswer();
  return { restarting: true };
}
