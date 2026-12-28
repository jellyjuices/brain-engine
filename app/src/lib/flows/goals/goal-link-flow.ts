import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { copy } from "@/content/index.ts";
import { queueGoalTodo } from "@/lib/sync/goal-writes.ts";
import { saveFlow } from "@/lib/flows/save/save-flow.ts";

export async function addGoalTodo(goal: string): Promise<void> {
  const text = await oneFieldSheet(copy.goals.todoSheet);
  if (text) await saveFlow(() => queueGoalTodo({ text, into: goal }), copy.toast.added);
}
