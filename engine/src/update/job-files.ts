import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { engineVersion } from "../core/engine.ts";
import { writeAtomic } from "../core/files.ts";
import { configDir } from "../core/home.ts";
import { UPDATE_JOB } from "../core/job-control.ts";
import { fillJob, isSameJob, type JobValues, valuesIn } from "../core/job-template.ts";
import { hasJobFile, jobFile, loadJob, unloadJob } from "../interface/service.ts";
import { freeJob, startJobs } from "./held-jobs.ts";
import type { Job } from "./job.ts";
import { service } from "./restart.ts";
import { savedRun } from "./run-state.ts";

const JOB_FILE = /^(com\.brain\.[a-z-]+)\.plist$/;

const templateFolder = (engine: string) => join(engine, "ops", "launchd");
const oldFilesFolder = (root: string, version = "") => join(root, ".brain", "update-jobs", version);
const reloadMark = (root: string) => join(root, ".brain", "update-job-reload");

const readIfThere = (file: string) => (existsSync(file) ? readFileSync(file, "utf8") : "");
const jobsIn = (folder: string) => (existsSync(folder) ? readdirSync(folder).flatMap((name) => JOB_FILE.exec(name)?.[1] ?? []) : []);

interface JobText {
  label: string;
  text: string;
}

function installedJobs(job: Job, engine: string): JobText[] {
  const deps = service(job, job.to);
  const labels = jobsIn(templateFolder(engine)).filter((label) => hasJobFile(label, deps));
  return labels.map((label) => ({ label, text: readFileSync(jobFile(label, deps), "utf8") }));
}

const templateOf = (engine: string, label: string) => readIfThere(join(templateFolder(engine), `${label}.plist`));

function installedValues(job: Job, label: string): JobValues {
  const own = ({ text, label: name }: JobText) => valuesIn(templateOf(job.engine, name), text);
  const installed = installedJobs(job, job.engine);
  const lastWins = [...installed.filter((one) => one.label !== label), ...installed.filter((one) => one.label === label)];
  return Object.assign({ HOME: homedir(), CONFIG: configDir() }, ...lastWins.map(own));
}

function newText(job: Job, dir: string, { label, text }: JobText): JobText[] {
  const template = templateOf(dir, label);
  if (isSameJob(templateOf(job.engine, label), template)) return [];
  try {
    const next = fillJob(template, installedValues(job, label));
    return isSameJob(next, text) ? [] : [{ label, text: next }];
  } catch (err) {
    job.outside.log(`The file of the job ${label} stays as it is. ${(err as Error).message}. Run ops/setup.sh to replace it`);
    return [];
  }
}

async function putJobFile(job: Job, { label, text }: JobText): Promise<void> {
  const deps = service(job, job.to);
  if (label === UPDATE_JOB) writeAtomic(reloadMark(job.root), "");
  else if (!(await freeJob(label, deps))) job.outside.log(`The job ${label} did not stop, so it reads its new file at the next login`);
  writeAtomic(jobFile(label, deps), text);
}

export const changedJobs = (job: Job) => jobsIn(oldFilesFolder(job.root, job.to));

export async function installJobFiles(job: Job, dir: string): Promise<void> {
  const old = installedJobs(job, dir);
  const next = old.flatMap((one) => newText(job, dir, one));
  const changed = new Set(next.map(({ label }) => label));
  for (const { label, text } of old) if (changed.has(label)) writeAtomic(join(oldFilesFolder(job.root, job.to), `${label}.plist`), text);
  for (const one of next) await putJobFile(job, one);
}

export function forgetOldJobFiles(job: Job): void {
  rmSync(oldFilesFolder(job.root, job.to), { recursive: true, force: true });
}

export async function restoreJobFiles(job: Job): Promise<void> {
  const folder = oldFilesFolder(job.root, job.to);
  for (const label of changedJobs(job)) await putJobFile(job, { label, text: readFileSync(join(folder, `${label}.plist`), "utf8") });
  forgetOldJobFiles(job);
}

export async function settleJobFiles(job: Job): Promise<void> {
  const folder = oldFilesFolder(job.root);
  const current = engineVersion(job.engine);
  for (const to of existsSync(folder) ? readdirSync(folder) : []) {
    const left = { ...job, to };
    const labels = changedJobs(left);
    try {
      if (to === current) forgetOldJobFiles(left);
      else await restoreJobFiles(left);
    } catch (err) {
      job.outside.log(`The old job files of the update to ${to} stay: ${(err as Error).message}`);
    }
    await startJobs(job, labels);
  }
}

export async function reloadUpdateJob(job: Job): Promise<void> {
  const deps = service(job, job.to);
  const mark = reloadMark(job.root);
  if (!existsSync(mark) || savedRun(job.root)?.state === "running") return;
  await unloadJob(UPDATE_JOB, deps);
  if (await loadJob(UPDATE_JOB, deps)) rmSync(mark, { force: true });
  else job.outside.log(`The job ${UPDATE_JOB} did not load again`);
}
