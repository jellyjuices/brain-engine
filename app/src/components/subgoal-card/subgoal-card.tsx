import clsx from "clsx";
import type { CSSProperties } from "react";
import { ProgressBar } from "@/components/progress-bar/progress-bar.tsx";
import { mixGradient } from "@/lib/design/area-mix.ts";
import { noteHref } from "@/lib/notes/model.ts";
import type { GoalRef } from "@shared/todos/index.ts";
import styles from "./subgoal-card.module.css";

export function SubgoalCard({ goal }: { goal: GoalRef }) {
  return (
    <a
      className={clsx(styles.glow, styles.card)}
      href={noteHref(goal.path)}
      style={
        goal.areas.length ? ({ "--card-mix": mixGradient(goal.areas) } as CSSProperties) : undefined
      }
    >
      <span className={styles.title}>{goal.title}</span>
      <span className={styles.meter}>
        <span className={styles.percent}>{goal.percent}%</span>
        <ProgressBar
          label={goal.title}
          done={goal.done}
          total={goal.total}
          areas={goal.areas}
          size="step"
        />
      </span>
    </a>
  );
}
