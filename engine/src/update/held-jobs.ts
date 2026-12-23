import { isInstalled, loadJob, type ServiceDeps, unloadJob, waitForIdle } from "../interface/service.ts";
import type { Job } from "./job.ts";
import { UpdateError } from "./outside.ts";
import { service } from "./restart.ts";

const NOTE_WRITERS = ["com.brain.pull", "com.brain.daily"];
const STILL_BUSY = "Another job still works on your notes. Try again in a few minutes.";

const installedWriters = (deps: ServiceDeps) => NOTE_WRITERS.filter((label) => isInstalled(label, deps));

export async function holdJobs(job: Job): Promise<void> {
  const deps = service(job, job.to);
  for (const label of installedWriters(deps)) {
    if (!(await waitForIdle(label, deps)) || !(await unloadJob(label, deps))) throw new UpdateError(STILL_BUSY);
  }
}

export async function loadJobs(job: Job): Promise<void> {
  const deps = service(job, job.to);
  for (const label of installedWriters(deps)) if (!(await loadJob(label, deps))) job.outside.log(`The job ${label} did not load again`);
}
