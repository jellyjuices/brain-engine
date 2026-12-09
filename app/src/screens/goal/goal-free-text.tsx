import type { GoalView } from "@shared/todos/index.ts";
import { editGoalField } from "./edit-goal-field.ts";
import { GoalSection } from "./goal-section.tsx";
import { GoalText } from "./goal-text.tsx";
import { copy } from "@/content/index.ts";

export interface GoalFreeTextProps {
  goal: GoalView;
  field: "description" | "why";
  title: string;
}

export function GoalFreeText({ goal, field, title }: GoalFreeTextProps) {
  const text = goal[field].trim();
  const words = copy.goals.fields;
  if (!text)
    return (
      <GoalText quiet label={words.addField(title)} onEdit={() => void editGoalField(goal, field)}>
        {words.addField(title)}
      </GoalText>
    );
  return (
    <GoalSection title={title}>
      <GoalText label={words.edit(title)} onEdit={() => void editGoalField(goal, field)}>
        {goal[field]}
      </GoalText>
    </GoalSection>
  );
}
