import type { GoalView } from "@shared/todos/index.ts";
import { editGoalField } from "./edit-goal-field.ts";
import { GoalText } from "./goal-text.tsx";
import { copy } from "@/content/index.ts";

export function GoalWhen({ goal }: { goal: GoalView }) {
  const when = (goal.when ?? "").trim();
  const words = copy.goals.fields;
  return (
    <GoalText
      quiet
      label={when ? words.edit(words.when) : words.addField(words.when)}
      onEdit={() => void editGoalField(goal, "when")}
    >
      {when ? words.whenLine(when) : words.addField(words.when)}
    </GoalText>
  );
}
