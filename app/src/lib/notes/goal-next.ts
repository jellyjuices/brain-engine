import type { GoalStep, GoalSummary } from "@shared/todos/index.ts";
import type { StoredNote } from "./model.ts";
import { allLoops, todoRef } from "./todos.ts";

export interface NextStep {
  goal: GoalSummary;
  step: GoalStep;
}

function stepOnDevice(notes: StoredNote[], step: GoalStep): GoalStep | undefined {
  const note = notes.find((n) => n.path === step.path);
  if (!note) return step;
  const open = allLoops([note], { done: false }).find(
    (loop) => !loop.dropped && todoRef(loop.path, loop.text) === step.ref,
  );
  return open && { ...step, due: open.due, every: open.every, priority: open.priority };
}

export function nextSteps(goals: GoalSummary[], notes: StoredNote[] | null): NextStep[] {
  return goals.flatMap((goal) => {
    const step = goal.next && stepOnDevice(notes ?? [], goal.next);
    return step ? [{ goal, step }] : [];
  });
}
