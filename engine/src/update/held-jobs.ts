import { UPDATE_JOB } from "../core/job-control.ts";
import { isInstalled, loadJob, type ServiceDeps, unloadJob, waitForIdle } from "../interface/service.ts";
import type { Job } from "./job.ts";
import { UpdateError } from "./outside.ts";
import { service } from "./restart.ts";

const NOTE_WRITERS = ["com.brain.pull", "com.brain.daily"];
const STILL_BUSY = "Another job still works on your notes. Try again in a few minutes.";

const installedWriters = (deps: ServiceDeps) => NOTE_WRITERS.filter((label) => isInstalled(label, deps));

export async function freeJob(label: string, deps: ServiceDeps): Promise<boolean> {
  return (!NOTE_WRITERS.includes(label) || (await waitForIdle(label, deps))) && unloadJob(label, deps);
}

export async function holdJobs(job: Job): Promise<void> {
  const deps = service(job, job.to);
  for (const label of installedWriters(deps)) if (!(await freeJob(label, deps))) throw new UpdateError(STILL_BUSY);
}

export async function startJobs(job: Job, labels: string[]): Promise<boolean> {
  const deps = service(job, job.to);
  let allOn = true;
  for (const label of labels.filter((name) => name !== UPDATE_JOB)) {
    if (await loadJob(label, deps)) continue;
    allOn = false;
    job.outside.log(`The job ${label} did not load again`);
  }
  return allOn;
}

export const loadJobs = (job: Job) => startJobs(job, installedWriters(service(job, job.to)));
