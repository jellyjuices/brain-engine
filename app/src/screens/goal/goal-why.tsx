import type { GoalView } from "@shared/todos/index.ts";
import { copy } from "@/content/index.ts";
import { editGoalField } from "./edit-goal-field.ts";
import { GoalAddButton } from "./goal-add-button.tsx";
import { GoalText } from "./goal-text.tsx";

export function GoalWhy({ goal }: { goal: GoalView }) {
  function onEdit() {
    void editGoalField(goal, "why");
  }
  if (!goal.why.trim()) return <GoalAddButton label={copy.goals.addWhy} onClick={onEdit} />;
  return <GoalText quote text={goal.why} onEdit={onEdit} />;
}
