import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Draft } from "../capture/actions.ts";
import { loadAll, readNote } from "../core/files.ts";
import { isActiveGoal } from "../core/goal-state.ts";
import { type Note, nowStamp } from "../core/notes.ts";
import type { GroupItem, Job } from "../interface/api-types-jobs.ts";
import { countOf } from "./group.ts";
import { fileDone, filedItems } from "./group-file.ts";
import { type Plan, writePlan } from "./plan.ts";
import { asksAt, findJob, groupAsk, isClosed, saveJob, undoneIds } from "./store.ts";
import { isPrivate, isShut, subjectPaths } from "./subjects.ts";

export interface Kept {
  kept: number;
  goal_ideas: string[];
  undo_id?: string;
}

export type Moves = Readonly<Record<string, string>>;

function checkInto(notes: readonly Note[], items: readonly GroupItem[], source: string): void {
  const shut = items.find((i) => isPrivate(i.into!) && !subjectPaths(notes).includes(i.into!));
  if (shut) throw new Error(`A helper never files into ${shut.into}. Nothing was filed.`);
  const gone = items.find((i) => !notes.some((n) => n.path === i.into));
  if (gone) throw new Error(`${gone.into} is gone. Nothing was filed.`);
  const subjects = new Set(subjectPaths(notes));
  const odd = items.find((i) => !subjects.has(i.into!) || (i.into === source && !isPrivate(source)));
  if (odd) throw new Error(`${odd.into} is not a subject. Nothing was filed.`);
}

function checkStill(root: string, job: Job, items: readonly GroupItem[]): void {
  const ask = groupAsk(job.kind);
  if (items.length && ask && !asksAt(root, job.note).includes(ask)) throw new Error(`This was ${ask === "split" ? "sorted" : "done"} already. Nothing was filed.`);
}

const countsOf = (items: readonly GroupItem[]) => ({ todos: countOf(items, "todo"), facts: countOf(items, "fact"), notes: countOf(items, "note"), questions: countOf(items, "question"), check: items.filter((i) => i.check).length });

const sourceOf = (root: string, job: Job) => (existsSync(join(root, job.note)) ? readNote(root, job.note) : undefined);

const draftAsNote = (d: Draft): Note => ({ path: d.rel, meta: d.meta, body: d.body, mtime: 0, links: [] });

function stillAimed(notes: readonly Note[], item: GroupItem): GroupItem {
  if (!item.toward || notes.some((n) => n.path === item.toward && isActiveGoal(n))) return item;
  return { ...item, toward: undefined };
}

function aimed(item: GroupItem, goal: string | undefined): GroupItem {
  return goal === undefined || item.kind !== "todo" ? item : { ...item, toward: goal || undefined };
}

function planFor(root: string, job: Job, found: readonly GroupItem[], drafts: readonly Draft[]): Plan | undefined {
  const notes = [...loadAll(root), ...drafts.map(draftAsNote)];
  const items = found.map((item) => stillAimed(notes, item));
  checkInto(notes, items, job.note);
  checkStill(root, job, items);
  const source = sourceOf(root, job);
  const files = filedItems(notes, items, job.by ?? "helper", isShut(root, job.note) ? undefined : source);
  const done = groupAsk(job.kind) && source ? fileDone(job.kind, source) : undefined;
  const all = done ? [...files, done] : files;
  return all.length ? { msg: `${job.kind} ${job.id}: kept ${items.length} from ${job.note}`, files: all, counts: countsOf(items) } : undefined;
}

function moved(item: GroupItem, into: string | undefined): GroupItem {
  if (!into) return item;
  if (item.kind === "goal_idea") throw new Error("A goal idea has no subject to change.");
  return { ...item, into, check: false, subject: undefined };
}

function writeOrRestore(root: string, job: Job, plan: Plan): ReturnType<typeof writePlan> {
  try {
    return writePlan(root, plan);
  } catch (e) {
    saveJob(root, job);
    throw e;
  }
}

export function keepItems(root: string, job: Job, ids: readonly string[], moves: Moves = {}, drafts: readonly Draft[] = [], goals: Moves = {}): Kept {
  const now = findJob(root, job.id);
  if (!now || isClosed(now, undoneIds(root))) throw new Error("This group is done already.");
  const keep = new Set(ids);
  const kept = (now.items ?? []).filter((i) => keep.has(i.id)).map((i) => aimed(moved(i, moves[i.id]), goals[i.id]));
  const goal_ideas = kept.filter((i) => i.kind === "goal_idea").map((i) => i.text);
  const plan = planFor(root, now, kept.filter((i) => i.kind !== "goal_idea" && i.into), drafts);
  const closing = saveJob(root, { ...now, closed: nowStamp(), undo_id: undefined, goal_ideas: goal_ideas.length ? goal_ideas : undefined });
  const out = plan && writeOrRestore(root, now, plan);
  saveJob(root, { ...closing, ...(out && { result: out.result }), ...(out?.undo_id && { undo_id: out.undo_id }) });
  return { kept: kept.length, goal_ideas, ...(out?.undo_id && { undo_id: out.undo_id }) };
}

export function closeEmpty(root: string, job: Job): Partial<Job> {
  const source = groupAsk(job.kind) ? sourceOf(root, job) : undefined;
  const done = source && fileDone(job.kind, source);
  const out = done ? writePlan(root, { msg: `${job.kind} ${job.id}: nothing found in ${job.note}`, files: [done], counts: {} }) : undefined;
  return { closed: nowStamp(), ...(out?.undo_id && { undo_id: out.undo_id }) };
}
