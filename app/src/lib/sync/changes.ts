import { applyDecision, type Decision, type TodoRef } from "./local-edit.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { forgetGoalEdit } from "./goal-edits.ts";
import { flush, has, isSending, remove } from "./outbox.ts";
import { getNote, putNotes } from "@/lib/storage/store.ts";
import { syncNow } from "./sync.ts";
import { queueDecision, queueUndo } from "./writes.ts";
import { takeUndoId } from "./undo-ids.ts";
import { nextDue } from "@shared/line/index.ts";
import { loopsIn } from "@shared/todos/index.ts";
import { todoRef } from "@/lib/notes/todos.ts";
import { dayLabel } from "@/lib/notes/when-label.ts";
import { copy } from "@/content/index.ts";

export interface Change {
  id: string;
  label: string;
  before: StoredNote | undefined;
  next?: string;
  renamed?: { was: string; now: string };
}

let last: Change | null = null;

function rolledTo(todo: TodoRef, d: Decision, now: string): string | undefined {
  if (!todo.every || (d.kind !== "done" && d.kind !== "skip")) return undefined;
  const due = todo.due && todo.due !== "someday" ? todo.due : now;
  return nextDue(todo.every, due, now);
}

function movedLabel(when: string, now: string) {
  if (when === "waiting") return copy.common.onHold;
  return copy.line.moved(when === "someday" ? copy.common.someday : dayLabel(when, now));
}

function labelFor(d: Decision, now: string, next: string | undefined) {
  if (d.kind === "move") return movedLabel(d.when, now);
  if (!next) return copy.toast.changeToast[d.kind];
  const day = dayLabel(next, now);
  return d.kind === "skip" ? copy.todos.skippedBack(day) : copy.todos.doneBack(day);
}

function renamedBy(todo: TodoRef, before: StoredNote, after: StoredNote): Change["renamed"] {
  const line = loopsIn(before).find((l) => !l.done && l.text === todo.text)?.line;
  const text = loopsIn(after).find((l) => l.line === line)?.text;
  if (text === undefined || text === todo.text) return undefined;
  return { was: todo.ref, now: todoRef(todo.path, text) };
}

export function settle(): void {
  void flush()
    .then(() => syncNow())
    .catch(() => undefined);
}

export async function applyChange(todo: TodoRef, d: Decision, now: string): Promise<Change> {
  const before = await getNote(todo.path);
  const after = before && applyDecision(before, todo, d, now);
  if (after) await putNotes([after]);
  const id = await queueDecision(todo.ref, d);
  const next = rolledTo(todo, d, now);
  const renamed = after && d.kind === "edit" ? renamedBy(todo, before, after) : undefined;
  last = {
    id,
    label: labelFor(d, now, next),
    before,
    ...(next && { next }),
    ...(renamed && { renamed }),
  };
  settle();
  return last;
}

export async function undoWrite(itemId: string): Promise<boolean> {
  if (isSending(itemId)) await flush();
  if (await has(itemId)) {
    await remove(itemId);
    return true;
  }
  const id = takeUndoId(itemId);
  if (!id) return false;
  forgetGoalEdit(itemId);
  await queueUndo(id);
  return true;
}

export async function undoChange(c: Change): Promise<boolean> {
  if (last?.id !== c.id) return false;
  last = null;
  if (!(await undoWrite(c.id))) return false;
  if (c.before) await putNotes([c.before]);
  settle();
  return true;
}

export function resetChanges() {
  last = null;
}
