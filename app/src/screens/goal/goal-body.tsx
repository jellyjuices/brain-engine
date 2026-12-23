import { useState } from "react";
import type { GoalView } from "@shared/todos/index.ts";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import { copy } from "@/content/index.ts";
import { isNewGoal } from "@/lib/notes/goal-page.ts";
import { GoalLinks } from "./goal-links.tsx";
import { GoalNow } from "./goal-now.tsx";
import { GoalStopNote } from "./goal-stop-note.tsx";
import { GoalWhy } from "./goal-why.tsx";
import { GoalWins } from "./goal-wins.tsx";
import styles from "./goal.module.css";

export function GoalBody({ goal }: { goal: GoalView }) {
  const [view, setView] = useState("now");
  const isNew = isNewGoal(goal);
  return (
    <div className={styles.page}>
      <GoalStopNote goal={goal} />
      {!isNew && <GoalWhy goal={goal} />}
      {isNew && goal.history.length === 0 ? (
        <GoalNow goal={goal} />
      ) : (
        <ViewTabs
          views={copy.goals.views}
          value={view}
          label={copy.goals.viewsLabel}
          onValueChange={setView}
          renderPanel={(shown) => (
            <div className={styles.view}>
              {shown === "now" && <GoalNow goal={goal} />}
              {shown === "linked" && <GoalLinks goal={goal} />}
              {shown === "history" && <GoalWins goal={goal} />}
            </div>
          )}
        />
      )}
    </div>
  );
}
