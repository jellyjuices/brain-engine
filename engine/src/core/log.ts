import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { LOG_FILE, nowStamp, parse } from "./notes.ts";
import { writeAtomic } from "./files.ts";
import { refuseAgentWrite } from "./agent-writes.ts";
import { aiView, shownText } from "./ai-view.ts";
import { lockedMark, maskLog } from "./locked-log.ts";
import type { LogEntry, UndoStep } from "./log-entry.ts";

export function diffLines(path: string, before: string, after: string): UndoStep {
  const beforeLines = before.split("\n");
  const afterLines = after.split("\n");
  let start = 0;
  while (start < beforeLines.length && start < afterLines.length && beforeLines[start] === afterLines[start]) start++;
  let endA = beforeLines.length, endB = afterLines.length;
  while (endA > start && endB > start && beforeLines[endA - 1] === afterLines[endB - 1]) { endA--; endB--; }
  return { path, line: start, removed: beforeLines.slice(start, endA), added: afterLines.slice(start, endB) };
}

export function log(root: string, message: string, extra: Omit<LogEntry, "at" | "msg" | "locked"> = {}): void {
  const entry: LogEntry = { at: nowStamp(), msg: aiView()?.restore(LOG_FILE, message) ?? message, ...extra };
  appendFileSync(join(root, LOG_FILE), JSON.stringify({ ...entry, ...lockedMark(root, entry) } satisfies LogEntry) + "\n", "utf8");
}

export function readLog(root: string, n = Infinity): LogEntry[] {
  const path = join(root, LOG_FILE);
  if (!existsSync(path)) return [];
  const out: LogEntry[] = [];
  for (const line of readFileSync(path, "utf8").split("\n").filter(Boolean)) {
    try {
      out.push(JSON.parse(line) as LogEntry);
    } catch {}
  }
  return out.slice(-n).reverse();
}

function masked(entries: LogEntry[]): (LogEntry | undefined)[] {
  const view = aiView();
  return view ? maskLog(view, entries) : entries;
}

export function shownLog(root: string, n = Infinity): LogEntry[] {
  if (!aiView()) return readLog(root, n);
  return masked(readLog(root)).filter((e) => e !== undefined).slice(0, n);
}

const readOrNull = (root: string, path: string) => (existsSync(join(root, path)) ? readFileSync(join(root, path), "utf8") : null);

function stepFor(path: string, before: string | null, after: string | null): UndoStep | undefined {
  if (before === after) return undefined;
  if (before === null) return { path, line: 0, removed: [], added: after!.split("\n"), file: "made" };
  if (after === null) return { path, line: 0, removed: before.split("\n"), added: [], file: "gone" };
  return diffLines(path, before, after);
}

export function changeFiles<T>(root: string, paths: string[], msg: string, fn: () => T): T {
  const unique = [...new Set(paths)];
  unique.forEach(refuseAgentWrite);
  const before = unique.map((p) => readOrNull(root, p));
  const result = fn();
  const steps = unique.flatMap((p, i) => stepFor(p, before[i], readOrNull(root, p)) ?? []);
  log(root, msg, steps.length ? { id: randomBytes(4).toString("hex"), undo: steps } : {});
  return result;
}

function changedSince(step: UndoStep): string {
  const quote = (lines: string[]) => shownText(step.path, lines.join("\n")).replaceAll("\n", "\n       ");
  return `${step.path} changed since. Undo it by hand:\n  now: ${quote(step.added)}\n  was: ${quote(step.removed)}`;
}

function textBefore(step: UndoStep, now: string): string | null {
  const lines = now.split("\n");
  if (lines.slice(step.line, step.line + step.added.length).join("\n") !== step.added.join("\n")) return null;
  lines.splice(step.line, step.added.length, ...step.removed);
  return lines.join("\n");
}

const breaks = (now: string, next: string): boolean => !!parse(next).error && !parse(now).error;

function planStep(root: string, step: UndoStep, pending: Map<string, string | null>): () => void {
  refuseAgentWrite(step.path);
  const full = join(root, step.path);
  const now = pending.has(step.path) ? pending.get(step.path)! : readOrNull(root, step.path);
  if (step.file === "made") {
    if (now !== step.added.join("\n")) throw new Error(changedSince(step));
    pending.set(step.path, null);
    return () => unlinkSync(full);
  }
  if (step.file === "gone") {
    if (now !== null) throw new Error(`${step.path} is back already. Nothing changed.`);
    pending.set(step.path, step.removed.join("\n"));
    return () => writeAtomic(full, step.removed.join("\n"));
  }
  const text = now === null ? null : textBefore(step, now);
  if (text === null) throw new Error(changedSince(step));
  if (breaks(now!, text)) throw new Error(`Undo would break ${step.path}. Nothing changed.`);
  pending.set(step.path, text);
  return () => writeAtomic(full, text);
}

export function logMark(root: string): number {
  const path = join(root, LOG_FILE);
  return existsSync(path) ? statSync(path).size : 0;
}

export function undoIdSince(root: string, mark: number): string | undefined {
  const path = join(root, LOG_FILE);
  if (!existsSync(path)) return undefined;
  const fresh = readFileSync(path).subarray(mark).toString("utf8").split("\n").filter(Boolean);
  const ids = fresh.flatMap((line) => {
    try {
      const e = JSON.parse(line) as LogEntry;
      return e.id && e.undo ? [e.id] : [];
    } catch {
      return [];
    }
  });
  return ids.at(-1);
}

const isUndoable = (e: LogEntry, undone: Set<string>) => !!(e.id && e.undo && !undone.has(e.id));
const undoneIds = (entries: LogEntry[]) => new Set(entries.flatMap((e) => (e.undoes ? [e.undoes] : [])));

export function pastTexts(root: string, path: string): string[] {
  const entries = readLog(root);
  const undone = undoneIds(entries);
  const steps = entries.filter((e) => isUndoable(e, undone)).flatMap((e) => e.undo!.filter((step) => step.path === path));
  const texts: string[] = [];
  let now = readOrNull(root, path);
  for (const step of steps) {
    if (now === null || step.file) break;
    now = textBefore(step, now);
    if (now !== null) texts.push(now);
  }
  return texts;
}

function pickEntry(entries: LogEntry[], undone: Set<string>, id?: string): LogEntry {
  const shown = masked(entries);
  if (id) {
    const hit = shown.find((e) => e?.id === id);
    if (!hit) throw new Error(`No change with id ${id}. Nothing changed.`);
    if (undone.has(id)) throw new Error(`${hit.msg} is undone already. Nothing changed.`);
    if (!isUndoable(hit, undone)) throw new Error(`${hit.msg} cannot be undone. Nothing changed.`);
    return hit;
  }
  const last = shown[entries.findIndex((e) => !e.undoes && !(e.id && undone.has(e.id)))];
  if (!last) throw new Error("Nothing to undo.");
  if (!isUndoable(last, undone)) throw new Error(`The last change cannot be undone: ${last.msg}. Nothing changed.`);
  return last;
}

export function undoLast(root: string, id?: string): { msg: string; line: string } {
  const entries = readLog(root);
  const undone = undoneIds(entries);
  const last = pickEntry(entries, undone, id);
  const pending = new Map<string, string | null>();
  const plans = last.undo!.map((step) => planStep(root, step, pending));
  for (const apply of plans) apply();
  log(root, `undo: ${last.msg}`, { undoes: last.id });
  return { msg: last.msg, line: `Undone: ${last.msg}` };
}
