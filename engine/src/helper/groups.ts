import { existsSync } from "node:fs";
import { join } from "node:path";
import { splitsByNote } from "../../shared/groups/index.ts";
import { readNote } from "../core/files.ts";
import { isLockedPath } from "../core/locked.ts";
import { titleOf } from "../core/notes.ts";
import type { UnsortedItem } from "../interface/api-types.ts";
import type { Group, GroupSource, GroupState, Job } from "../interface/api-types-jobs.ts";
import { type Answer, savedAnswers } from "./answers.ts";
import { asksAt, groupAsk, isClosed, listJobs, undoneIds } from "./store.ts";

const GROUP_KINDS: readonly string[] = ["split", "enrich", "intake_summary"];

export const isGroupJob = (job: Job) => GROUP_KINDS.includes(job.kind);

const stillAsked = (root: string, job: Job) => {
  const ask = groupAsk(job.kind);
  return !ask || asksAt(root, job.note).includes(ask);
};

const isOpen = (root: string, job: Job, undone: ReadonlySet<string>) =>
  isGroupJob(job) && !isClosed(job, undone) && (job.state === "done" ? !!job.items : !isLockedPath(root, job.note)) && stillAsked(root, job);

const stateOf = (job: Job): GroupState => (job.state === "done" ? "ready" : job.state);

function sourceOf(root: string, job: Job, answers: ReadonlyMap<string, Answer>): GroupSource {
  const title = existsSync(join(root, job.note)) ? titleOf(readNote(root, job.note)) : job.note;
  const answer = job.answer ? answers.get(job.answer) : undefined;
  return { note: job.note, title, ...(answer && { lens: answer.lens, line: answer.line }), ...(answer?.question && { question: answer.question }) };
}

function groupOf(root: string, job: Job, answers: ReadonlyMap<string, Answer>): Group {
  return {
    id: job.id,
    kind: job.kind as Group["kind"],
    source: sourceOf(root, job, answers),
    state: stateOf(job),
    run: job.tries,
    made: job.made,
    ...(job.reason && { reason: job.reason }),
    ...(job.by && { by: job.by }),
    ...(job.care && { care: true }),
    ...(job.state === "done" && { items: job.items }),
  };
}

export function openGroups(root: string, helperOn = true): Group[] {
  const undone = undoneIds(root);
  const jobs = listJobs(root)
    .filter((j) => (helperOn || j.state === "done") && isOpen(root, j, undone))
    .sort((a, b) => b.made.localeCompare(a.made));
  const answers = new Map((jobs.some((j) => j.answer) ? savedAnswers(root) : []).map((a) => [a.id, a]));
  return jobs.map((j) => groupOf(root, j, answers));
}

function answerRow(group: Group): UnsortedItem {
  return { path: group.source.note, created: group.made, text: group.source.line ?? "", kind: "answer", title: group.source.question ?? group.source.title, group };
}

export function withGroups(root: string, rows: readonly UnsortedItem[], helperOn: boolean): UnsortedItem[] {
  const groups = openGroups(root, helperOn);
  const splits = splitsByNote(groups);
  const answers = groups.filter((g) => g.kind === "intake_summary" && g.source.line !== undefined).map(answerRow);
  return [...rows.map((row) => (splits.has(row.path) ? { ...row, group: splits.get(row.path) } : row)), ...answers];
}
