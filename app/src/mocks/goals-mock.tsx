import { useState } from "react";
import { List } from "@/components/list/list.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { Toasts } from "@/components/toast/toasts.tsx";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import { GoalsContext, useGoalsMock } from "./goals-context.ts";
import { GoalPageG1, GoalsPageG1 } from "./goals-g1.tsx";
import { GoalPageG2, GoalsPageG2 } from "./goals-g2.tsx";
import { GoalRow } from "./goals-row.tsx";
import { GoalsSheetHost } from "./goals-sheet-host.tsx";
import type { Approach, Scenario, Start } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";
import { useGoalsState } from "./use-goals-state.ts";
import styles from "./goals-page.module.css";

const STOPS = ["paused", "done", "archived"] as const;

function StoppedPage() {
  const { back, goals, open } = useGoalsMock();
  return (
    <>
      <PageHeader title={W.stopped} onBack={back} />
      <div className={styles.page}>
        {STOPS.map((kind) => {
          const stopped = goals.filter((goal) => goal.stop?.kind === kind);
          if (stopped.length === 0) return null;
          return (
            <section key={kind} aria-label={W[kind]}>
              <SectionHeader title={W[kind]} />
              <List variant="plain">
                {stopped.map((goal) => (
                  <GoalRow key={goal.id} goal={goal} onOpen={() => open(goal.id)} />
                ))}
              </List>
            </section>
          );
        })}
      </div>
    </>
  );
}

function CurrentScreen({ approach }: { approach: Approach }) {
  const { goals, place } = useGoalsMock();
  const goal = place.name === "goal" && goals.find((g) => g.id === place.id);
  if (place.name === "stopped") return <StoppedPage />;
  if (place.name === "goal" && goal)
    return approach === "G1" ? (
      <GoalPageG1 goal={goal} history={place.view === "history"} />
    ) : (
      <GoalPageG2 goal={goal} view={place.view} />
    );
  return approach === "G1" ? <GoalsPageG1 /> : <GoalsPageG2 />;
}

interface GoalsAppProps {
  approach: Approach;
  scenario: Scenario;
  start: Start;
}

function GoalsApp({ approach, scenario, start }: GoalsAppProps) {
  const state = useGoalsState(approach, scenario, start);
  return (
    <GoalsContext value={state}>
      <main className={styles.screen}>
        <CurrentScreen approach={approach} />
      </main>
      <GoalsSheetHost />
    </GoalsContext>
  );
}

export function GoalsMock({ approach, start }: { approach: Approach; start: Start }) {
  const [scenario, setScenario] = useState<Scenario>("full");
  const [from, setFrom] = useState(start);
  return (
    <div className={styles.frame}>
      <GoalsApp key={scenario} approach={approach} scenario={scenario} start={from} />
      <div className={styles.scenario}>
        <span className={styles.label}>{approach}</span>
        <ViewTabs
          views={W.scenarios}
          value={scenario}
          label={W.scenario}
          onValueChange={(next) => {
            setFrom("goals");
            setScenario(next as Scenario);
          }}
        />
      </div>
      <Toasts />
    </div>
  );
}
