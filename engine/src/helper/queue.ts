import { randomBytes } from "node:crypto";
import { needsCare } from "../../shared/care/index.ts";
import { type OutsideLink, outsideLinks } from "../../shared/outside.ts";
import { nowStamp } from "../core/notes.ts";
import { lensPath } from "../intake/lenses.ts";
import type { Job } from "../interface/api-types-jobs.ts";
import { answersOf, savedAnswers } from "./answers.ts";
import { helperConfig } from "./config.ts";
import { NOT_READ } from "./pull.ts";
import { reachFor } from "./pull-tools.ts";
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

function pullJob(note: string, line: string, link: OutsideLink): Job {
  const job: Job = { id: randomBytes(4).toString("hex"), kind: "pull", note, state: "waiting", tries: 0, made: nowStamp(), url: link.url, line };
  return reachFor(link.tool, link.url) ? job : { ...job, state: "done", reason: NOT_READ, finished: job.made };
}

export function jobsForLinks(root: string, note: string | undefined, line: string): string[] {
  if (!note || !helperConfig()) return [];
  const had = new Set(listJobs(root).flatMap((j) => (j.kind === "pull" && j.url ? [j.url] : [])));
  const ids = outsideLinks(line)
    .filter((l) => !had.has(l.url))
    .map((l) => saveJob(root, pullJob(note, line, l)).id);
  if (ids.length) kickJobs(root);
  return ids;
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
