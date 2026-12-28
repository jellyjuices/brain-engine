import { existsSync } from "node:fs";
import { join } from "node:path";
import { seeingAll } from "../core/ai-view.ts";
import { loadAll } from "../core/files.ts";
import { isLockedPath } from "../core/locked.ts";
import { nowStamp } from "../core/notes.ts";
import { aiOn } from "../core/privacy.ts";
import { withoutLocked } from "../core/without-locked.ts";
import type { Job, JobKind } from "../interface/api-types-jobs.ts";
import { helperConfig } from "./config.ts";
import { isGroupJob } from "./groups.ts";
import type { Proposal } from "./group.ts";
import { runEnrich } from "./enrich.ts";
import { closeEmpty } from "./keep.ts";
import { type Plan, writePlan } from "./plan.ts";
import { runPull } from "./pull.ts";
import { PullError } from "./pull-mcp.ts";
import { runQuestions } from "./questions.ts";
import { withoutRepeats } from "./repeats.ts";
import { HelperError, REASONS } from "./runner.ts";
import { runSplit } from "./split.ts";
import { ASK_KIND, askOf, asksAt, findJob, isClosed, nextJob, noteAsks, pairJob, pruneJobs, queueJob, recoverJobs, requeueJob, saveJob, undoneIds } from "./store.ts";
import { runSummary } from "./summary.ts";

export type KindRun = (root: string, job: Job, signal: AbortSignal) => Promise<Plan | Proposal>;

export const KINDS: Record<JobKind, KindRun> = { split: runSplit, enrich: runEnrich, questions: runQuestions, intake_summary: runSummary, pull: runPull };

export const DOWN_RETRY = { ms: 60_000 };

interface Worker {
  started: boolean;
  retry?: NodeJS.Timeout;
  running?: Promise<void>;
  again?: boolean;
  current?: { waiting: Job; ctl: AbortController };
}

const WORKERS = new Map<string, Worker>();

function workerFor(root: string): Worker {
  const had = WORKERS.get(root);
  if (had) return had;
  const w: Worker = { started: false };
  WORKERS.set(root, w);
  return w;
}

function finish(root: string, job: Job, extra: Partial<Job>): Job {
  return saveJob(root, { ...job, ...extra, finished: nowStamp() });
}

function stillAsked(root: string, job: Job): boolean {
  const ask = askOf(job.kind);
  if (!ask) return true;
  if (!existsSync(join(root, job.note))) {
    finish(root, job, { state: "failed", reason: "The note is gone." });
    return false;
  }
  if (asksAt(root, job.note).includes(ask)) return true;
  finish(root, job, { state: "done", reason: "Done by another helper." });
  return false;
}

function reasonOf(e: unknown): string {
  if (e instanceof HelperError || e instanceof PullError) return e.message;
  return "Something went wrong.";
}

function held(root: string, job: Job, p: Proposal): Partial<Job> {
  const care = p.care || job.care;
  const { items, dropped, repeats } = withoutRepeats(root, job.id, loadAll(root), p.items);
  const plan = { items, result: { counts: { ...p.counts, ...(dropped && { dropped }), ...(repeats && { repeats }) }, paths: [] }, ...(care && { care: true }) };
  return items.length || care ? plan : { ...plan, ...closeEmpty(root, job) };
}

function splitMade(root: string, job: Job, result: Job["result"]): void {
  if (job.kind !== "pull" || !result?.counts.resources) return;
  for (const path of result.paths) queueJob(root, path, "split");
}

async function runKind(root: string, job: Job, signal: AbortSignal): Promise<Plan | Proposal> {
  const out = await KINDS[job.kind](root, job, signal);
  if (!aiOn()) throw new HelperError("aiOff");
  return out;
}

async function runAndWrite(root: string, waiting: Job, job: Job, signal: AbortSignal): Promise<void> {
  const out = await runKind(root, job, signal);
  if (signal.aborted) return;
  if (isLockedPath(root, job.note)) return void saveJob(root, waiting);
  if (!stillAsked(root, job)) return;
  const done = "items" in out ? held(root, job, out) : writePlan(root, out);
  finish(root, job, { state: "done", ...done });
  splitMade(root, job, done.result);
}

async function runOne(root: string, w: Worker, waiting: Job, model: string): Promise<"ran" | "skipped" | "down"> {
  if (!stillAsked(root, waiting)) return "skipped";
  const job = saveJob(root, { ...waiting, state: "working", tries: waiting.tries + 1, started: nowStamp(), by: model });
  const ctl = new AbortController();
  w.current = { waiting, ctl };
  try {
    await withoutLocked(root, () => runAndWrite(root, waiting, job, ctl.signal));
    return "ran";
  } catch (e) {
    if (ctl.signal.aborted) return "ran";
    if (e instanceof HelperError && e.waits) {
      saveJob(root, { ...job, state: "waiting", tries: waiting.tries });
      return "down";
    }
    finish(root, job, { state: "failed", reason: reasonOf(e) });
    return "ran";
  } finally {
    w.current = undefined;
  }
}

async function drain(root: string, w: Worker): Promise<void> {
  for (;;) {
    const job = helperConfig() && nextJob(root);
    const cfg = job && helperConfig(job.kind);
    if (!cfg) break;
    const step = await runOne(root, w, job, cfg.model);
    if (step === "down") return retryLater(root, w);
  }
}

function retryLater(root: string, w: Worker): void {
  w.again = false;
  if (w.retry) clearTimeout(w.retry);
  w.retry = setTimeout(() => {
    w.retry = undefined;
    kickJobs(root);
  }, DOWN_RETRY.ms);
  w.retry.unref();
}

export function kickJobs(root: string): void {
  const w = workerFor(root);
  if (!w.started) return;
  if (w.running) {
    w.again = true;
    return;
  }
  w.running = seeingAll(() => drain(root, w))
    .catch(() => undefined)
    .finally(() => {
      w.running = undefined;
      if (w.again) {
        w.again = false;
        kickJobs(root);
      }
    });
}

export function jobsForAsks(root: string, note: string, asks: string[]): string[] {
  if (!helperConfig()) return [];
  const ids = asks.filter((a) => ASK_KIND[a]).map((a) => queueJob(root, note, ASK_KIND[a]).id);
  kickJobs(root);
  return ids;
}

function queueOpenAsks(root: string): void {
  for (const note of loadAll(root)) {
    for (const kind of noteAsks(note).map((a) => ASK_KIND[a]).filter(Boolean)) if (!pairJob(root, note.path, kind)) queueJob(root, note.path, kind);
  }
}

export function startJobs(root: string): void {
  workerFor(root).started = true;
  recoverJobs(root);
  if (!helperConfig()) return;
  pruneJobs(root, (note) => asksAt(root, note));
  resumeJobs(root);
}

export function resumeJobs(root: string): void {
  if (!workerFor(root).started || !helperConfig()) return;
  queueOpenAsks(root);
  kickJobs(root);
}

export function pauseJobs(root: string): void {
  const current = WORKERS.get(root)?.current;
  if (!current || current.ctl.signal.aborted) return;
  current.ctl.abort();
  saveJob(root, current.waiting);
}

export function stopJob(root: string, job: Job): Job {
  if (job.state !== "waiting" && job.state !== "working") return job;
  const w = WORKERS.get(root);
  if (w?.current?.waiting.id === job.id) w.current.ctl.abort();
  return finish(root, job, { state: "failed", reason: REASONS.stopped });
}

export function retryJob(root: string, id: string): Job | undefined {
  const job = findJob(root, id);
  if (!job) return undefined;
  const again = job.state === "failed" || (job.state === "done" && (job.kind === "pull" || (isGroupJob(job) && !isClosed(job, undoneIds(root)))));
  const next = again ? requeueJob(root, job) : job;
  kickJobs(root);
  return next;
}

export function idleJobs(root: string): Promise<void> {
  return workerFor(root).running ?? Promise.resolve();
}
