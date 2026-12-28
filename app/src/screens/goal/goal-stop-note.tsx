import type { GoalView } from "@shared/todos/index.ts";
import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import { bringBackGoal } from "@/lib/flows/goals/goal-fields-flow.ts";
import { stopWords } from "@/lib/notes/goal-page.ts";
import styles from "./goal.module.css";

export function GoalStopNote({ goal }: { goal: GoalView }) {
  const words = stopWords(goal);
  if (!words) return null;
  return (
    <div className={styles.stopNote}>
      <p>{words}</p>
      <Button variant="outlined" size="sm" onClick={() => void bringBackGoal(goal)}>
        {copy.goals.bringBack}
      </Button>
    </div>
  );
}
