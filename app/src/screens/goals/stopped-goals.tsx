import type { GoalSummary } from "@shared/todos/index.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { GoalListRow } from "./goal-list-row.tsx";
import { LoadedGoals } from "./loaded-goals.tsx";
import styles from "./goals.module.css";

const STOPS = ["paused", "done", "archived"] as const;

function StopSection({ title, goals }: { title: string; goals: GoalSummary[] }) {
  if (goals.length === 0) return null;
  return (
    <section aria-label={title}>
      <SectionHeader title={title} />
      <List variant="plain">
        {goals.map((goal) => (
          <GoalListRow key={goal.path} goal={goal} />
        ))}
      </List>
    </section>
  );
}

export function StoppedGoals() {
  return (
    <>
      <PageHeader title={copy.goals.stopped} fallback="/goals" />
      <div className={styles.page}>
        <LoadedGoals>
          {({ stopped }) => (
            <>
              {stopped.length === 0 && <EmptyState title={copy.goals.noStopped} />}
              {STOPS.map((state) => (
                <StopSection
                  key={state}
                  title={copy.goals.stops[state].name}
                  goals={stopped.filter((goal) => goal.state === state)}
                />
              ))}
            </>
          )}
        </LoadedGoals>
      </div>
    </>
  );
}
