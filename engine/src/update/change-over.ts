import { basename, join } from "node:path";
import { readLog } from "../core/log.ts";
import { holdJobs, loadJobs, startJobs } from "./held-jobs.ts";
import { removeRelease, switchTo } from "./install.ts";
import { changedJobs, installJobFiles, restoreJobFiles } from "./job-files.ts";
import type { Job, Progress } from "./job.ts";
import { filesLoggedAfter, saveFiles, saveNotes, takeBack } from "./notes-history.ts";
import { UpdateError } from "./outside.ts";
import { startServer, stopServer, waitForServer } from "./restart.ts";

const NOT_MIGRATED = "Your notes could not change to the new version.";
const NOT_STARTED = "The new version did not start.";
const JOB_NOT_STARTED = "A background job of the new version did not start.";
const OLD_IS_DOWN = "The update did not work, and the old version does not answer. Restart the home server.";
const NOTES_ARE_NEW = "The new version did not work, and some notes kept its changes.";

interface NotesChange {
  state: "untouched" | "changing" | "saved";
  commit?: string;
  save: () => string | undefined;
}

function saveChange(notes: NotesChange): true {
  notes.commit = notes.save();
  notes.state = "saved";
  return true;
}

function migrate(job: Job, dir: string, notes: NotesChange): void {
  const message = `Change the notes for version ${job.to}`;
  const before = readLog(job.root).length;
  notes.state = "changing";
  notes.save = () => saveNotes(job.root, message, job.outside);
  const args = ["--disable-warning=ExperimentalWarning", join(dir, "engine", "bin", "brain.ts"), "migrate", "--all", "--write"];
  const done = job.outside.run(process.execPath, args, { env: { BRAIN_HOME: job.root }, minutes: 10 });
  if (done.ok) notes.save = () => saveFiles(job.root, filesLoggedAfter(job.root, before), message, job.outside);
  saveChange(notes);
  if (done.ok) return;
  job.outside.log(`The migration failed\n${done.out}`);
  throw new UpdateError(NOT_MIGRATED);
}

async function attempt<T>(job: Job, work: () => T | Promise<T>): Promise<T | undefined> {
  try {
    return await work();
  } catch (err) {
    job.outside.log(`While going back: ${(err as Error).message}`);
    return undefined;
  }
}

async function notesGoBack(job: Job, notes: NotesChange): Promise<boolean> {
  if (notes.state === "untouched") return true;
  if (notes.state === "changing" && !(await attempt(job, () => saveChange(notes)))) return false;
  await attempt(job, () => saveNotes(job.root, `Before the return from version ${job.to}`, job.outside));
  const { commit } = notes;
  return !commit || !!(await attempt(job, () => takeBack(job.root, commit, job.outside)));
}

async function goBack(job: Job, base: string, from: string, notes: NotesChange): Promise<string | undefined> {
  await attempt(job, () => stopServer(job));
  await attempt(job, () => switchTo(base, basename(job.engine)));
  const changed = changedJobs(job);
  await attempt(job, () => restoreJobFiles(job));
  const clean = await notesGoBack(job, notes);
  const up = await attempt(job, () => waitForServer(job, from));
  await attempt(job, () => startJobs(job, changed));
  await attempt(job, () => removeRelease(base, job.to));
  if (!up) return OLD_IS_DOWN;
  return clean ? undefined : NOTES_ARE_NEW;
}

export async function changeOver(progress: Progress, base: string, dir: string, from: string): Promise<void> {
  const { job } = progress;
  const notes: NotesChange = { state: "untouched", save: () => undefined };
  try {
    await progress.run("migrate", async () => {
      await holdJobs(job);
      await stopServer(job);
      saveNotes(job.root, `Before the update to version ${job.to}`, job.outside);
      migrate(job, dir, notes);
      await installJobFiles(job, dir);
      switchTo(base, job.to);
    });
    await progress.run("restart", () => startServer(job, job.to));
    await progress.run("check", async () => {
      if (!(await waitForServer(job, job.to))) throw new UpdateError(NOT_STARTED);
      if (!(await startJobs(job, changedJobs(job)))) throw new UpdateError(JOB_NOT_STARTED);
    });
  } catch (err) {
    const worse = await goBack(job, base, from, notes);
    throw worse ? new UpdateError(worse) : err;
  } finally {
    await loadJobs(job);
  }
}
