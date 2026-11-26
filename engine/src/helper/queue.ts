import { needsCare } from "../../shared/care/index.ts";
import { lensPath } from "../intake/lenses.ts";
import type { Job } from "../interface/api-types-jobs.ts";
import { answersOf, savedAnswers } from "./answers.ts";
import { helperConfig } from "./config.ts";
import { listJobs, queueJob, saveJob } from "./store.ts";
import { kickJobs } from "./worker.ts";

function queued(root: string, job: Job, care: boolean): string {
  if (care) saveJob(root, { ...job, care: true });
  kickJobs(root);
  return job.id;
}

export function jobForJournal(root: string, path: string, care = false): string | undefined {
  return helperConfig() ? queued(root, queueJob(root, path, "split"), care) : undefined;
}

export function jobForAnswer(root: string, lens: string, care = false): string | undefined {
  const answer = helperConfig() ? answersOf(root, lens).at(-1) : undefined;
  return answer && queued(root, queueJob(root, lensPath(lens), "intake_summary", answer.id), care);
}

export function unqueuedAnswers(root: string) {
  const had = new Set(listJobs(root).flatMap((j) => (j.answer ? [j.answer] : [])));
  return savedAnswers(root).filter((a) => !had.has(a.id));
}

export function queueAnswers(root: string): number {
  const fresh = unqueuedAnswers(root);
  for (const a of fresh) {
    const job = queueJob(root, lensPath(a.lens), "intake_summary", a.id);
    if (needsCare(a.line, a.raw)) saveJob(root, { ...job, care: true });
  }
  if (fresh.length) kickJobs(root);
  return fresh.length;
}
