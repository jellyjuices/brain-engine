import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { GoalProgress } from "@/components/goal-progress/goal-progress.tsx";
import { SubgoalLink } from "@/components/subgoal-link/subgoal-link.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import type { GoalSummary } from "@shared/todos/index.ts";
import { noteHref } from "@/lib/notes/model.ts";
import clsx from "clsx";
import type { CSSProperties } from "react";
import { mixGradient } from "@/lib/design/area-mix.ts";
import glowStyles from "@/components/subgoal-card/subgoal-card.module.css";
import styles from "./goals.module.css";
import { copy } from "@/content/index.ts";

export interface GoalCardProps {
  goal: GoalSummary;
}

export function GoalCard({ goal }: GoalCardProps) {
  return (
    <article
      className={clsx(glowStyles.glow, styles.card)}
      aria-label={goal.title}
      style={
        goal.areas?.length
          ? ({ "--card-mix": mixGradient(goal.areas) } as CSSProperties)
          : undefined
      }
    >
      <h2 className={styles.title}>
        <a href={noteHref(goal.path)}>{goal.title}</a>
      </h2>
      <GoalProgress goal={goal} />
      {goal.subgoals.map((sub) => (
        <SubgoalLink key={sub.path} goal={sub} />
      ))}
      {goal.decisions.length > 0 && (
        <section aria-label={copy.goals.decisions}>
          <SectionHeader title={copy.goals.decisions} as="h3" />
          <List>
            {goal.decisions.map((d) => (
              <ListRow key={d.path} title={d.title} href={noteHref(d.path)} chevron />
            ))}
          </List>
        </section>
      )}
    </article>
  );
}
