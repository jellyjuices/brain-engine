import type { GoalView } from "@shared/todos/index.ts";
import { copy } from "@/content/index.ts";
import { freeTexts } from "@/lib/notes/goal-tabs.ts";
import { editGoalField } from "./edit-goal-field.ts";
import { GoalSection } from "./goal-section.tsx";
import { GoalText } from "./goal-text.tsx";
import styles from "./goal.module.css";

export function GoalFreeText({ goal }: { goal: GoalView }) {
  const texts = freeTexts(goal);
  if (texts.length === 0) return null;
  return (
    <GoalSection title={copy.notes.notes}>
      <div className={styles.freeTexts}>
        {texts.map(({ field, text }) => (
          <GoalText key={field} text={text} onEdit={() => void editGoalField(goal, field)} />
        ))}
      </div>
    </GoalSection>
  );
}
