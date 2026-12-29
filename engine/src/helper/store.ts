import { randomBytes } from "node:crypto";
import { existsSync, readdirSync, readFileSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { hasNote, readNote, writeAtomic } from "../core/files.ts";
import { isLockedPath } from "../core/locked.ts";
import { readLog } from "../core/log.ts";
import { type Note, nowStamp } from "../core/notes.ts";
import type { Job, JobKind } from "../interface/api-types-jobs.ts";

export const ASK_KIND: Record<string, JobKind> = { split: "split", enrich: "enrich", intake: "questions" };
const ID = /^[0-9a-f]{8}$/;
const KEEP_DAYS = 30;

export const groupAsk = (kind: JobKind): "split" | "enrich" | undefined => (kind === "split" || kind === "enrich" ? kind : undefined);

export function askOf(kind: JobKind): string | undefined {
  return Object.keys(ASK_KIND).find((a) => ASK_KIND[a] === kind);
}

export function undoneIds(root: string): Set<string> {
  return new Set(readLog(root).flatMap((e) => (e.undoes ? [e.undoes] : [])));
}

export const isClosed = (job: Job, undone: ReadonlySet<string>) => !!job.closed && !(job.undo_id && undone.has(job.undo_id));

export const isWaitingJournal =(n: Note) => n.path.startsWith("journal/") && n.meta.sorted === false;

export function noteAsks(note: Note): string[] {
  if (isWaitingJournal(note)) return ["split"];
  return Array.isArray(note.meta.asks) ? note.meta.asks.map(String) : [];
}

export function asksAt(root: string, path: string): string[] {
  return hasNote(root, path) ? noteAsks(readNote(root, path)) : [];
}

function jobsDir(root: string): string {
  return join(root, ".brain", "jobs");
}

function jobFile(root: string, id: string): string {
  return join(jobsDir(root), `${id}.json`);
}

function readJob(root: string, file: string): Job | undefined {
  try {
    return JSON.parse(readFileSync(join(jobsDir(root), file), "utf8")) as Job;
  } catch {
    return undefined;
  }
}

export function listJobs(root: string): Job[] {
  if (!existsSync(jobsDir(root))) return [];
  return readdirSync(jobsDir(root))
    .filter((f) => f.endsWith(".json"))
    .map((f) => readJob(root, f))
    .filter((j): j is Job => !!j);
}

export function findJob(root: string, id: string): Job | undefined {
  return ID.test(id) && existsSync(jobFile(root, id)) ? readJob(root, `${id}.json`) : undefined;
}

export function saveJob(root: string, job: Job): Job {
  writeAtomic(jobFile(root, job.id), JSON.stringify(job, null, 2) + "\n");
  return job;
}

export function pairJob(root: string, note: string, kind: JobKind, answer?: string): Job | undefined {
  return listJobs(root).find((j) => j.note === note && j.kind === kind && j.answer === answer);
}

function fresh(job: Job): Job {
  return { id: job.id, kind: job.kind, note: job.note, state: "waiting", tries: job.tries, made: job.made, ...(job.session && { session: job.session }), ...(job.answer && { answer: job.answer }), ...(job.care && { care: true }), ...(job.url && { url: job.url }), ...(job.line && { line: job.line }) };
}

export function queueJob(root: string, note: string, kind: JobKind, answer?: string): Job {
  const had = pairJob(root, note, kind, answer);
  if (had && (had.state === "waiting" || had.state === "working")) return had;
  if (had) return saveJob(root, fresh(had));
  const job: Job = { id: randomBytes(4).toString("hex"), kind, note, state: "waiting", tries: 0, made: nowStamp(), ...(answer && { answer }) };
  return saveJob(root, job);
}

export function requeueJob(root: string, job: Job): Job {
  return saveJob(root, { ...fresh(job), ...(job.kind === "pull" && { refresh: true }) });
}

export function nextJob(root: string): Job | undefined {
  const rank = (j: Job) => (j.kind === "intake_summary" ? 0 : 1);
  return listJobs(root)
    .filter((j) => j.state === "waiting")
    .sort((a, b) => rank(a) - rank(b) || a.made.localeCompare(b.made))
    .find((j) => !isLockedPath(root, j.note));
}

export function recoverJobs(root: string): void {
  for (const job of listJobs(root).filter((j) => j.state === "working")) saveJob(root, { ...job, state: "waiting" });
}

export function pruneJobs(root: string, asksOf: (note: string) => string[]): void {
  const cutoff = Date.now() - KEEP_DAYS * 86_400_000;
  for (const job of listJobs(root)) {
    if (job.state !== "done" && job.state !== "failed") continue;
    if (job.goal_ideas?.length) continue;
    if (Date.parse(job.finished ?? job.made) >= cutoff) continue;
    const ask = askOf(job.kind);
    if (!ask || asksOf(job.note).includes(ask)) continue;
    unlinkSync(jobFile(root, job.id));
  }
}

export function redactJobs(root: string, has: (text: string) => boolean): number {
  let count = 0;
  for (const job of listJobs(root)) {
    const items = job.items?.filter((i) => ![i.text, i.from, i.about ?? "", i.repeat ?? ""].some(has));
    if (!items || items.length === job.items!.length) continue;
    count += job.items!.length - items.length;
    const goal_ideas = job.goal_ideas?.filter((g) => !has(g));
    saveJob(root, { ...job, items, goal_ideas: goal_ideas?.length ? goal_ideas : undefined, ...(!items.length && !job.closed && { closed: nowStamp() }) });
  }
  return count;
}
