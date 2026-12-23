import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import type { TodoPick } from "@/lib/notes/goal-link.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { todoRef } from "@/lib/notes/todos.ts";
import { go } from "@/lib/platform/router.ts";
import { queueGoalTodo, queueToward } from "@/lib/sync/goal-writes.ts";
import type { OutboxItem } from "@/lib/sync/outbox.ts";
import { saveFlow } from "./save-flow.ts";

async function queueLinks(goal: StoredNote, picks: TodoPick[]): Promise<OutboxItem[]> {
  const queued: OutboxItem[] = [];
  for (const { path, text } of picks) {
    if (path) queued.push(await queueToward({ ref: todoRef(path, text), toward: goal.path }));
  }
  return queued;
}

async function queueNew(goal: StoredNote, picks: TodoPick[]): Promise<OutboxItem[]> {
  const queued: OutboxItem[] = [];
  for (const { path, text } of picks) {
    if (!path) queued.push(await queueGoalTodo({ text, into: goal.path }));
  }
  return queued;
}

export async function linkTodos(goal: StoredNote, picks: TodoPick[]): Promise<void> {
  try {
    const queued = await queueLinks(goal, picks);
    const last = queued.at(-1);
    if (last)
      await saveFlow(() => Promise.resolve(last), copy.goals.linked(queued.length, goal.title));
  } catch {
    toast(copy.toast.failed, { tone: "error" });
  }
}

export async function addGoalTodo(goal: string): Promise<void> {
  const text = await oneFieldSheet(copy.goals.todoSheet);
  if (text) await saveFlow(() => queueGoalTodo({ text, into: goal }), copy.toast.added);
}

export async function addTodosToGoal(goal: StoredNote, items: TodoPick[]): Promise<boolean> {
  const ok = await saveFlow(async () => {
    const queued = [...(await queueLinks(goal, items)), ...(await queueNew(goal, items))];
    const last = queued.at(-1);
    if (!last) throw new Error("nothing to add");
    return last;
  }, copy.sort.addedTo(goal.title));
  if (ok) go(noteHref(goal.path), true);
  return ok;
}
