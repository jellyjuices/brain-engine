import type { GoalView } from "@shared/todos/index.ts";
import { copy } from "@/content/index.ts";
import { goalDay } from "@/lib/notes/goal-page.ts";
import { goalPatch, type GoalFields } from "@/lib/sync/goal-patch.ts";
import {
  queueGoalFields,
  queueGoalOrder,
  queueGoalTie,
  type GoalTiePayload,
  type TieEnd,
} from "@/lib/sync/goal-writes.ts";
import { saveFlow, type DoneToast } from "@/lib/flows/save/save-flow.ts";

function saveFields(goal: GoalView, fields: GoalFields, done: string | DoneToast) {
  return saveFlow(() => queueGoalFields(goalPatch(goal, fields)), done);
}

export function saveGoalField(goal: GoalView, fields: GoalFields, field: string) {
  return saveFields(goal, fields, copy.goals.fields.edited(field, goal.title));
}

export function bringBackGoal(goal: GoalView) {
  return saveFields(goal, { status: "active" }, copy.goals.isActive(goal.title));
}

export function dateGoal(goal: GoalView, when: string) {
  const message = copy.goals.options.setTo(goalDay(when));
  return saveFields(goal, { when }, { message, detail: goal.title });
}

export function pauseGoal(goal: GoalView, back: string) {
  const message = copy.goals.options.pausedUntil(goalDay(back));
  return saveFields(goal, { status: "paused", back }, { message, detail: goal.title });
}

export function stopGoal(goal: GoalView, status: "done" | "archived") {
  const message = status === "done" ? copy.common.done : copy.goals.options.archived;
  return saveFields(goal, { status }, { message, detail: goal.title });
}

export function tieGoals(goal: GoalView, other: TieEnd, kind: GoalTiePayload["kind"]) {
  const { path, title, areas } = goal;
  return saveFlow(
    () => queueGoalTie({ path, to: other.path, kind, ends: [{ path, title, areas }, other] }),
    {
      detail: other.title,
      ...(kind === "none"
        ? { message: copy.goals.options.linkRemoved, tone: "deleted" }
        : { message: copy.goals.ties[kind] }),
    },
  );
}

export function orderGoals(paths: string[], restore?: () => Promise<void>) {
  return saveFlow(() => queueGoalOrder({ paths }), copy.goals.moved, false, restore);
}
