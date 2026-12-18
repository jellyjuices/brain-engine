import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Note } from "../core/notes.ts";
import { loadAll } from "../core/files.ts";
import {
  lensPrivacy,
  markStageDone,
  readSettings,
  stagesDone,
  tracksDone,
  writeTracksDone,
} from "./lenses.ts";
import { findStage, type Stage } from "./stages.ts";

export interface ScopedLine {
  line: string;
  ok: boolean | null;
}

const WORK_SCOPED = "work-scoped";
const NOT_SCOPED = "Work is not scoped yet. Missing:\n";

function workLineCount(root: string, rel: string): number {
  const path = join(root, rel);
  if (!existsSync(path)) return 0;
  return readFileSync(path, "utf8")
    .split("\n")
    .filter((l) => l.includes(" · work")).length;
}

function isActiveProject(n: Note): boolean {
  return n.meta.type === "Project" && (n.meta.status === "active" || n.meta.status === undefined);
}

function projectMoves(p: Note): boolean {
  const hasTodo = /^- \[ \] /m.test(p.body);
  const isWaiting = p.meta.waiting !== undefined || p.body.includes("waiting");
  return hasTodo || isWaiting;
}

function projectsLine(notes: Note[]): ScopedLine {
  return {
    line: "Every active project has an open to-do or waits on someone",
    ok: notes.filter(isActiveProject).every(projectMoves),
  };
}

function isIntakeCapture(n: Note): boolean {
  return n.meta.type === "Capture" && Array.isArray(n.meta.tags) && n.meta.tags.includes("intake");
}

function inInbox(n: Note): boolean {
  return n.path.split("/")[0] === "inbox" && !n.meta.outcome;
}

function inboxLine(notes: Note[]): ScopedLine {
  const left = notes.filter(isIntakeCapture).filter(inInbox);
  return { line: "No work dump line is left in the Inbox", ok: left.length === 0 };
}

function fearLine(root: string): ScopedLine {
  const skipped = stagesDone(readSettings(root))["work-fear"] !== undefined;
  return {
    line: "One work fear and one wish, or a skip",
    ok: workLineCount(root, "me/future.md") >= 1 || skipped,
  };
}

export function workScoped(root: string, notes: Note[] = loadAll(root)): ScopedLine[] {
  return [
    projectsLine(notes),
    { line: "Each work area had its questions", ok: null },
    inboxLine(notes),
    { line: "Values holds three work lines", ok: workLineCount(root, "me/values.md") >= 3 },
    { line: "One real work day is on record", ok: workLineCount(root, "me/day.md") >= 1 },
    fearLine(root),
    { line: "The owner says this covers their work for now", ok: null },
  ];
}

function stageSkipped(root: string, stage: Stage): boolean {
  return stage.lenses.length > 0 && stage.lenses.every((lens) => lensPrivacy(root, lens) === "skip");
}

export function selfScoped(root: string): boolean {
  const done = stagesDone(readSettings(root));
  for (let i = 1; i <= 7; i++) {
    const stage = findStage(String(i));
    if (stage && !done[stage.key] && !stageSkipped(root, stage)) return false;
  }
  return true;
}

function assertWorkScoped(root: string): void {
  const missing = workScoped(root).filter((l) => l.ok === false);
  if (missing.length) throw new Error(NOT_SCOPED + missing.map((l) => `- ${l.line}`).join("\n"));
}

function markSelfIfScoped(root: string): void {
  if (selfScoped(root) && !tracksDone(readSettings(root)).self) writeTracksDone(root, "self");
}

export function markStage(root: string, q: string): Stage {
  const stage = findStage(q);
  if (!stage)
    throw new Error(`unknown stage ${q}. Use a number 0 to 12, W1 to W11, a stage name or a lens.`);
  if (stage.key === WORK_SCOPED) assertWorkScoped(root);
  const result = markStageDone(root, q);
  if (stage.key === WORK_SCOPED) writeTracksDone(root, "work");
  else if (stage.track === "self" || stage.track === "both") markSelfIfScoped(root);
  return result;
}
