import type { GoalView } from "@shared/todos/index.ts";
import { editGoalField } from "./edit-goal-field.ts";
import { GoalSection } from "./goal-section.tsx";
import { GoalText } from "./goal-text.tsx";
import { copy } from "@/content/index.ts";

export function GoalFreeText({ goal }: { goal: GoalView }) {
  const title = copy.goals.about;
  if (!goal.description.trim()) return null;
  return (
    <GoalSection title={title}>
      <GoalText
        text={goal.description}
        label={copy.goals.fields.edit(title)}
        onEdit={() => void editGoalField(goal, "description")}
      />
    </GoalSection>
  );
}
