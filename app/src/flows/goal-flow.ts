import type { GoalStep } from "@shared/todos/index.ts";
import { stepTodo } from "@/lib/notes/goals.ts";
import { queueCrossOff } from "@/lib/sync/goal-writes.ts";
import { saveFlow } from "./save-flow.ts";
import { tickTodo } from "./todo-flow.ts";
import { copy } from "@/content/index.ts";

async function crossOffFlow(step: GoalStep, goal: string): Promise<void> {
  await saveFlow(
    () => queueCrossOff({ path: step.path, text: step.text }),
    copy.goals.targetDone(step.text, goal),
  );
}

export function doneStep(step: GoalStep, subject: string, goal: string): Promise<void> {
  const todo = stepTodo(step, subject);
  return todo ? tickTodo(todo, goal) : crossOffFlow(step, goal);
}
