import { engineVersion } from "../core/engine.ts";
import { loadJobs } from "./held-jobs.ts";
import { settleJobFiles } from "./job-files.ts";
import type { Job } from "./job.ts";
import { waitForServer } from "./restart.ts";
import { endOfDeadRun, type SavedRun, saveRun } from "./run-state.ts";

export async function endDeadRun(job: Job, run: SavedRun): Promise<void> {
  const version = engineVersion(job.engine);
  job.outside.log(`The update to ${run.to} stopped before it ended, in the step ${run.step}`);
  await settleJobFiles(job);
  if (!(await waitForServer(job, version))) job.outside.log(`The server does not answer as version ${version}`);
  await loadJobs(job);
  saveRun(job.root, { ...endOfDeadRun(run, version), passed: run.passed });
}
