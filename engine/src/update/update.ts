import { basename } from "node:path";
import { engineVersion } from "../core/engine.ts";
import { UPDATE_JOB } from "../core/job-control.ts";
import type { UpdateRun, UpdateStep } from "../interface/api-types-update.ts";
import { changeOver } from "./change-over.ts";
import { endDeadRun } from "./dead-run.ts";
import { deployApp } from "./deploy-app.ts";
import { downloadRelease } from "./download.ts";
import { loadJobs } from "./held-jobs.ts";
import { installRelease, pruneReleases } from "./install.ts";
import { forgetOldJobFiles, settleJobFiles } from "./job-files.ts";
import { type Job, type JobOptions, makeJob, mustBeReady, mustBeRelease, Progress, reasonOf, type Release } from "./job.ts";
import { UpdateError } from "./outside.ts";
import { holdLock, isLive, isWaiting, putBack, readRun, savedRun, saveRun } from "./run-state.ts";

export const BUSY = "An update is running now.";
const NO_JOB = "The update job did not start. Run ops/setup.sh on the home server.";

async function sendApp(progress: Progress, dir: string): Promise<UpdateRun> {
  try {
    await progress.run("app", () => deployApp(progress.job, dir));
    return progress.end("done");
  } catch (err) {
    return progress.end("appFailed", reasonOf(err, progress.job.outside));
  }
}

function dropOldVersions(job: Job, base: string): void {
  const { outside, engine, to } = job;
  try {
    forgetOldJobFiles(job);
    pruneReleases(base, [to, basename(engine)]);
  } catch (err) {
    outside.log(`Old versions stay: ${(err as Error).message}`);
  }
}

async function runSteps(job: Job, { base, repo }: Release): Promise<UpdateRun> {
  const progress = new Progress(job, "download");
  let dir: string;
  try {
    await settleJobFiles(job);
    await loadJobs(job);
    const archive = await progress.run("download", () => downloadRelease(repo, job.to, job.outside));
    dir = await progress.run("install", () => installRelease(base, job.to, archive, job.outside));
    await changeOver(progress, base, dir, engineVersion(job.engine));
  } catch (err) {
    return progress.end("failed", reasonOf(err, job.outside));
  }
  dropOldVersions(job, base);
  return sendApp(progress, dir);
}

async function whileLocked<T>(root: string, work: () => Promise<T>): Promise<T> {
  const release = holdLock(root);
  if (!release) throw new UpdateError(BUSY);
  try {
    return await work();
  } finally {
    release();
  }
}

export function runUpdate(root: string, to: string, opts: JobOptions = {}): Promise<UpdateRun> {
  const job = makeJob(root, to, opts);
  return whileLocked(root, async () => runSteps(job, mustBeReady(job)));
}

async function runStep(job: Job, step: UpdateStep): Promise<UpdateRun> {
  const progress = new Progress(job, step);
  try {
    if (step !== "app") return await runSteps(job, mustBeReady(job));
    mustBeRelease(job);
    await settleJobFiles(job);
    await loadJobs(job);
  } catch (err) {
    return progress.end(step === "app" ? "appFailed" : "failed", reasonOf(err, job.outside));
  }
  return sendApp(progress, job.engine);
}

async function takeUp(root: string, opts: JobOptions): Promise<UpdateRun | undefined> {
  const run = savedRun(root);
  if (run?.state !== "running") return undefined;
  const job = makeJob(root, run.to, opts);
  if (isWaiting(run)) return runStep(job, run.step);
  await endDeadRun(job, run);
  return undefined;
}

export async function runWaiting(root: string, opts: JobOptions = {}): Promise<UpdateRun | undefined> {
  const run = savedRun(root);
  const isDead = run?.state === "running" && !isLive(root, run);
  return isWaiting(run) || isDead ? whileLocked(root, () => takeUp(root, opts)) : undefined;
}

function askJob(job: Job, step: "download" | "app"): void {
  const before = savedRun(job.root);
  if (isLive(job.root, before)) throw new UpdateError(BUSY);
  saveRun(job.root, { to: job.to, step, state: "running", waiting: true });
  const started = job.outside.run("launchctl", ["kickstart", `gui/${process.getuid?.() ?? 501}/${UPDATE_JOB}`]);
  if (started.ok) return;
  putBack(job.root, before);
  job.outside.log(`The job ${UPDATE_JOB} did not start\n${started.out}`);
  throw new UpdateError(NO_JOB);
}

export function startUpdate(root: string, version: string, opts: JobOptions = {}): void {
  const job = makeJob(root, version, opts);
  mustBeReady(job);
  askJob(job, "download");
}

export function startApp(root: string, opts: JobOptions = {}): void {
  const job = makeJob(root, "", opts);
  mustBeRelease(job);
  const to = engineVersion(job.engine);
  if (readRun(root, to)?.state !== "appFailed") throw new UpdateError("The app on your devices does not need this step.");
  askJob({ ...job, to }, "app");
}
