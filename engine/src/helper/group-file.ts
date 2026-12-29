import { posix } from "node:path";
import { appendToSection, LOOPS_HEADING, newTodoLine, NOTES_HEADING, SEP, type TodoPatch } from "../../shared/line/index.ts";
import { whenFrom } from "../capture/file.ts";
import { brokenTop } from "../core/files.ts";
import { dump, type Note, titleOf, today } from "../core/notes.ts";
import type { GroupItem, JobKind } from "../interface/api-types-jobs.ts";
import { byToken, oneLine } from "./mark.ts";
import type { PlanFile } from "./plan.ts";
import { isWaitingJournal, noteAsks } from "./store.ts";

function whenPatch(word: string | undefined): TodoPatch {
  const when = word ? whenFrom(word) : undefined;
  if (!when || when.kind === "note") return {};
  if (when.kind === "someday" || when.kind === "waiting") return { outcome: when.kind };
  return { due: when.due ?? today() };
}

export function linkBack(into: string, source: Note): string {
  return `[${oneLine(titleOf(source)).replace(/[[\]]/g, "")}](${posix.relative(posix.dirname(into), source.path)})`;
}

function towardLink(into: string, goal: Note | undefined): string[] {
  return goal ? [linkBack(into, goal)] : [];
}

function todoLine(item: GroupItem, by: string, from: string | undefined, goal: Note | undefined): string {
  const toward = towardLink(item.into!, goal);
  return newTodoLine({ text: item.text, by, ...(from && { from }), ...whenPatch(item.when), ...(item.check && { check: true }), ...(toward.length && { toward }) });
}

function headOf(item: GroupItem): (string | undefined)[] {
  if (item.kind === "note") return ["feeling", item.text, item.about && `about ${oneLine(item.about)}`];
  return item.kind === "question" ? ["open", item.text] : [item.text];
}

function noteLine(item: GroupItem, by: string, from?: string): string {
  const head = headOf(item);
  const parts = [...head, item.check && "check", byToken(by), from && `from ${from}`];
  return `- ${today()}${SEP}${parts.filter(Boolean).join(SEP)}`;
}

export function filedItems(notes: readonly Note[], items: readonly GroupItem[], by: string, source: Note | undefined): PlanFile[] {
  const byPath = new Map(notes.map((n) => [n.path, n]));
  const bodies = new Map<string, string>();
  for (const item of items) {
    const into = item.into!;
    if (byPath.get(into)!.error) throw brokenTop(into);
    const from = source && linkBack(into, source);
    const body = bodies.get(into) ?? byPath.get(into)!.body;
    const added = item.kind === "todo" ? appendToSection(body, LOOPS_HEADING, todoLine(item, oneLine(by), from, item.toward ? byPath.get(item.toward) : undefined)) : appendToSection(body, NOTES_HEADING, noteLine(item, by, from));
    bodies.set(into, added);
  }
  return [...bodies].map(([path, body]) => ({ path, text: dump(byPath.get(path)!.meta, body) }));
}

export function askOff(source: Note, ask: string, body = source.body): PlanFile | undefined {
  if (!noteAsks(source).includes(ask)) return undefined;
  const asks = noteAsks(source).filter((a) => a !== ask);
  const meta = Object.fromEntries(Object.entries(source.meta).filter(([k]) => k !== "asks"));
  return { path: source.path, text: dump(asks.length ? { ...meta, asks } : meta, body) };
}

export function fileDone(kind: JobKind, source: Note): PlanFile | undefined {
  if (kind === "enrich") return askOff(source, "enrich");
  return isWaitingJournal(source) ? { path: source.path, text: dump({ ...source.meta, sorted: today() }, source.body) } : askOff(source, "split");
}
