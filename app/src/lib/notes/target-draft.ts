import { tidyText } from "@shared/line/index.ts";
import type { GoalRow, GoalTarget } from "@shared/todos/index.ts";

export interface TargetDraftRow {
  id: string;
  text: string;
  was?: string;
}

export interface TargetDraft {
  text: string;
  was?: string;
  rows: TargetDraftRow[];
}

export interface TargetRowRequest {
  text: string;
  was?: string;
}

export type TargetRequest =
  | { path: string; text: string; was?: string; rows: TargetRowRequest[] }
  | { path: string; was: string; remove: true };

export function openRows(target: GoalTarget): GoalRow[] {
  return target.rows.filter((row) => !row.done);
}

export function blankRow(): TargetDraftRow {
  return { id: crypto.randomUUID(), text: "" };
}

function savedRow({ text }: GoalRow): TargetDraftRow {
  return { id: crypto.randomUUID(), text, was: text };
}

export function draftOf(target?: GoalTarget): TargetDraft {
  if (!target) return { text: "", rows: [] };
  return { text: target.text, was: target.text, rows: openRows(target).map(savedRow) };
}

function filledRows(draft: TargetDraft): TargetRowRequest[] {
  return draft.rows
    .map(({ text, was }) => ({ text: tidyText(text), ...(was !== undefined && { was }) }))
    .filter((row) => row.text !== "");
}

export function targetRequest(path: string, draft: TargetDraft) {
  const { was } = draft;
  return {
    path,
    text: tidyText(draft.text),
    ...(was !== undefined && { was }),
    rows: filledRows(draft),
  };
}

export function sameDraft(a: TargetDraft, b: TargetDraft): boolean {
  return JSON.stringify(targetRequest("", a)) === JSON.stringify(targetRequest("", b));
}

function keptRow(row: TargetDraftRow, open: string[]): TargetDraftRow[] {
  if (row.was === undefined || open.includes(row.was)) return [row];
  return row.text.trim() === row.was ? [] : [{ id: row.id, text: row.text }];
}

function asNew({ text, rows }: TargetDraft): TargetDraft {
  return { text, rows: rows.map((row) => ({ id: row.id, text: row.text })) };
}

export function rebasedDraft(
  draft: TargetDraft,
  before: GoalTarget | undefined,
  after: GoalTarget | undefined,
): TargetDraft {
  if (!after) return asNew(draft);
  const known = before ? openRows(before).map((row) => row.text) : [];
  const now = openRows(after);
  const words = now.map((row) => row.text);
  const added = now.filter((row) => !known.includes(row.text));
  return {
    text: draft.text,
    was: after.text,
    rows: [...draft.rows.flatMap((row) => keptRow(row, words)), ...added.map(savedRow)],
  };
}
