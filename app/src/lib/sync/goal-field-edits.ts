import { tidyText } from "@shared/line/index.ts";
import { isGoalState } from "@shared/todos/index.ts";
import type { GoalSummary } from "@shared/todos/index.ts";
import type { GoalFieldsPayload } from "./goal-writes.ts";

export function changeFields<T extends GoalSummary>(
  goal: T,
  fields: GoalFieldsPayload,
  day: string,
): T {
  const { path: _path, base: _base, was: _was, status, back, ...rest } = fields;
  const title = rest.title === undefined ? goal.title : tidyText(rest.title);
  const changed = { ...goal, ...rest, title };
  if (!isGoalState(status)) return changed;
  const stopped = status === "done" || status === "archived" ? day : undefined;
  return { ...changed, status, state: status, back, stopped, backToday: false };
}
