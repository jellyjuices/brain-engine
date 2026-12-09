import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState, type CSSProperties } from "react";
import { PencilSimpleIcon } from "@phosphor-icons/react";
import { GoalProgress } from "@/components/goal-progress/goal-progress.tsx";
import { GoalStepRow } from "@/components/goal-step-row/goal-step-row.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { List } from "@/components/list/list.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import { mixGradient } from "@/lib/design/area-mix.ts";
import { GoalCard } from "@/screens/goals/goal-card.tsx";
import { GoalSection } from "@/screens/goal/goal-section.tsx";
import cards from "@/screens/goals/goals.module.css";
import page from "@/screens/goal/goal.module.css";
import type { GoalStep, GoalSummary } from "@shared/todos/index.ts";

function step(text: string, path: string, done = false): GoalStep {
  return { text, done, path, goal: path };
}

function goal(title: string, steps: GoalStep[], areas: string[]): GoalSummary {
  const done = steps.filter((s) => s.done).length;
  return {
    path: `goals/${title}.md`,
    title,
    status: "active",
    percent: Math.round((done / steps.length) * 100),
    done,
    total: steps.length,
    areas,
    recent: done,
    subgoals: [],
    decisions: [],
  };
}

const STRENGTH = "goals/Lift 3 days a week.md";
const FOOD = "goals/Eat 160 g protein.md";
const SLEEP = "goals/Sleep 8 hours.md";
const OWN = "goals/Get Jacked.md";

const SUB_STEPS: Record<string, GoalStep[]> = {
  [STRENGTH]: [
    step("Book a gym intro", STRENGTH, true),
    step("Write a push pull legs plan", STRENGTH),
    step("Buy lifting shoes", STRENGTH),
  ],
  [FOOD]: [step("Plan 5 high protein meals", FOOD), step("Buy a food scale", FOOD)],
  [SLEEP]: [step("Phone out of the bedroom", SLEEP, true), step("Bed by 23:00", SLEEP, true)],
};

const SUBS = [
  goal("Lift 3 days a week", SUB_STEPS[STRENGTH] ?? [], ["fitness"]),
  goal("Eat 160 g protein", SUB_STEPS[FOOD] ?? [], ["health"]),
  goal("Sleep 8 hours", SUB_STEPS[SLEEP] ?? [], ["health", "fitness"]),
];

const OWN_STEPS = [step("Take a before photo", OWN)];
const PARENT = goal("Get Jacked", [...Object.values(SUB_STEPS).flat(), ...OWN_STEPS], ["fitness"]);

function rows(list: GoalStep[]) {
  return (
    <List variant="plain">
      {list.map((s) => (
        <GoalStepRow
          surface="primary"
          key={s.text}
          step={s}
          goal={PARENT.title}
          subject=""
          showSubject={false}
        />
      ))}
    </List>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ maxWidth: "var(--layout-max-width)" }}>
      <PageHeader
        title={PARENT.title}
        kicker="Goal"
        areas={PARENT.areas}
        fallback="/goals"
        action={<IconButton icon={PencilSimpleIcon} label="Edit goal" />}
      />
      <div className={page.body}>
        <div className={page.progress}>
          <GoalProgress goal={PARENT} />
        </div>
        {children}
      </div>
    </div>
  );
}

function SubgoalCards() {
  return (
    <div style={{ display: "grid", gap: "var(--space-md)", padding: "0 var(--space-md)" }}>
      {SUBS.map((g) => (
        <GoalCard key={g.path} goal={g} />
      ))}
    </div>
  );
}

function CardsFirst() {
  return (
    <Shell>
      <GoalSection title="Subgoals" count={SUBS.length}>
        <SubgoalCards />
      </GoalSection>
      <GoalSection title="To-dos" count={OWN_STEPS.length}>
        {rows(OWN_STEPS)}
      </GoalSection>
    </Shell>
  );
}

function CardsWithNext() {
  return (
    <Shell>
      <GoalSection title="Subgoals" count={SUBS.length}>
        <div style={{ display: "grid", gap: "var(--space-md)", padding: "0 var(--space-md)" }}>
          {SUBS.map((g) => {
            const open = (SUB_STEPS[g.path] ?? []).filter((s) => !s.done).slice(0, 2);
            return (
              <article
                key={g.path}
                className={cards.card}
                style={{ "--card-mix": mixGradient(g.areas) } as CSSProperties}
              >
                <h2 className={cards.title}>
                  <a href={`#/note/${g.path}`}>{g.title}</a>
                </h2>
                <GoalProgress goal={g} />
                {open.length > 0 && <section>{rows(open)}</section>}
              </article>
            );
          })}
        </div>
      </GoalSection>
      <GoalSection title="To-dos" count={OWN_STEPS.length}>
        {rows(OWN_STEPS)}
      </GoalSection>
    </Shell>
  );
}

function Tabs() {
  const [view, setView] = useState("subgoals");
  return (
    <Shell>
      <div style={{ padding: "0 var(--space-md)" }}>
        <ViewTabs
          label="Goal views"
          value={view}
          onValueChange={setView}
          views={[
            { value: "subgoals", label: `Subgoals ${SUBS.length}` },
            { value: "todos", label: `To-dos ${OWN_STEPS.length}` },
          ]}
        />
      </div>
      {view === "subgoals" ? <SubgoalCards /> : rows(OWN_STEPS)}
    </Shell>
  );
}

function SubgoalsMock({ look }: { look: "cards" | "next" | "tabs" }) {
  if (look === "next") return <CardsWithNext />;
  if (look === "tabs") return <Tabs />;
  return <CardsFirst />;
}

const meta = {
  title: "Mocks/Subgoals on a goal",
  component: SubgoalsMock,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof SubgoalsMock>;

export default meta;
type Story = StoryObj<typeof meta>;

export const B1SubgoalCards: Story = { name: "B1 Subgoal cards", args: { look: "cards" } };
export const B2CardsWithNextTodos: Story = {
  name: "B2 Cards with next to-dos",
  args: { look: "next" },
};
export const B3Tabs: Story = { name: "B3 Subgoals and To-dos tabs", args: { look: "tabs" } };
