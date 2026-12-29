import type { AiView } from "./ai-view.ts";
import { hasNote } from "./files.ts";
import { lockedNotes } from "./locked.ts";
import type { LogEntry, UndoStep } from "./log-entry.ts";
import { LOG_FILE } from "./notes.ts";

const MOVE = /(\S+\.md) → (\S+\.md)/g;
const LINK_TARGET = /\]\([^)]*\)/g;

type Named = Pick<LogEntry, "msg" | "undo">;

const stepsOf = ({ undo = [] }: Named): UndoStep[] => undo;
const namesPath = (e: Named, path: string): boolean => e.msg.includes(path) || stepsOf(e).some((step) => step.path === path);
const linesOf = (step: UndoStep): string => [step.path, ...step.removed, ...step.added].join("\n");

export function lockedMark(root: string, entry: Named): Pick<LogEntry, "locked"> {
  const withoutLinks = { ...entry, msg: entry.msg.replace(LINK_TARGET, "]") };
  const named = [...lockedNotes(root).keys()].filter((path) => namesPath(withoutLinks, path));
  const moved = [...entry.msg.matchAll(MOVE)].map(([, from, to]) => [from!, to!]).filter((ends) => ends.some((path) => named.includes(path)));
  const locked = [...new Set([...named, ...moved.flat()])];
  return locked.length ? { locked } : {};
}

const isUnnamedThread = (view: AiView, e: LogEntry) => e.msg.startsWith('thread "') && [...view.hidden].some((path) => path.startsWith("me/"));

function hidesEntry(view: AiView, e: LogEntry): boolean {
  const steps = stepsOf(e);
  const isMarked = view.hasWords && !!e.locked;
  return isMarked || steps.some((step) => view.hidden.has(step.path)) || view.names(e.msg) || isUnnamedThread(view, e) || view.holdsWord([e.msg, ...steps.map(linesOf)].join("\n"));
}

export function lockedThen(view: Pick<AiView, "hasWords" | "holdsWord">, e: LogEntry): string[] {
  if (!view.hasWords) return [];
  const steps = stepsOf(e).filter((step) => view.holdsWord(linesOf(step)));
  return [...(e.locked ?? []), ...steps.map((step) => step.path)];
}

export function maskLog(view: AiView, newestFirst: readonly LogEntry[]): (LogEntry | undefined)[] {
  const gone = new Set<string>();
  return newestFirst.map((e) => {
    for (const path of lockedThen(view, e)) if (!gone.has(path) && !hasNote(view.root, path)) gone.add(path);
    const isHidden = hidesEntry(view, e) || [...gone].some((path) => namesPath(e, path));
    return isHidden ? undefined : { ...e, msg: view.hide(LOG_FILE, e.msg) };
  });
}
