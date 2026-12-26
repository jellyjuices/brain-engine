import { useState } from "react";
import type { GoalView } from "@shared/todos/index.ts";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import { copy } from "@/content/index.ts";
import { isNewGoal } from "@/lib/notes/goal-page.ts";
import { hasLinked } from "@/lib/notes/goal-tabs.ts";
import { GoalHistory } from "./goal-history.tsx";
import { GoalLinks } from "./goal-links.tsx";
import { GoalNow } from "./goal-now.tsx";
import { GoalStopNote } from "./goal-stop-note.tsx";
import { GoalWhy } from "./goal-why.tsx";
import styles from "./goal.module.css";

export interface GoalBodyProps {
  goal: GoalView;
  linkedBeside?: boolean;
}

export function GoalBody({ goal, linkedBeside = false }: GoalBodyProps) {
  const [picked, setView] = useState("now");
  const view = linkedBeside && picked === "linked" ? "now" : picked;
  const views = copy.goals.views.filter(({ value }) => !linkedBeside || value !== "linked");
  const isNew = isNewGoal(goal);
  const hasTabs = !isNew || goal.history.length > 0 || hasLinked(goal);
  return (
    <div className={styles.page}>
      <GoalStopNote goal={goal} />
      {!isNew && <GoalWhy goal={goal} />}
      {!hasTabs && <GoalNow goal={goal} />}
      {hasTabs && (
        <ViewTabs
          views={views}
          value={view}
          label={copy.goals.viewsLabel}
          onValueChange={setView}
          renderPanel={(shown) => (
            <div className={styles.view}>
              {shown === "now" && <GoalNow goal={goal} />}
              {shown === "linked" && <GoalLinks goal={goal} />}
              {shown === "history" && <GoalHistory goal={goal} />}
            </div>
          )}
        />
      )}
    </div>
  );
}
