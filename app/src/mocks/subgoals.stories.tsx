import type { Meta, StoryObj } from "@storybook/react-vite";
import type { CSSProperties, ReactNode } from "react";
import { PencilSimpleIcon } from "@phosphor-icons/react";
import { GoalProgress } from "@/components/goal-progress/goal-progress.tsx";
import { GoalStepRow } from "@/components/goal-step-row/goal-step-row.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { List } from "@/components/list/list.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { ProgressBar } from "@/components/progress-bar/progress-bar.tsx";
import { mixGradient } from "@/lib/design/area-mix.ts";
import { GoalSection } from "@/screens/goal/goal-section.tsx";
import { GoalText } from "@/screens/goal/goal-text.tsx";
import page from "@/screens/goal/goal.module.css";
import type { GoalRef, GoalStep } from "@shared/todos/index.ts";
import styles from "./subgoals.module.css";

function step(text: string): GoalStep {
  return { text, done: false, path: "goals/Get Jacked.md", goal: "goals/Get Jacked.md" };
}

function sub(title: string, done: number, total: number, areas: string[]): GoalRef {
  const percent = Math.round((done / total) * 100);
  return { path: `goals/${title}.md`, title, status: "active", percent, done, total, areas };
}

const SUBS = [
  sub("Lift 3 days a week", 1, 3, ["fitness"]),
  sub("Eat 160 g protein", 0, 2, ["health"]),
  sub("Sleep 8 hours", 2, 2, ["health", "fitness"]),
  sub("Run a 5 km", 1, 4, ["fitness"]),
];

const OWN_STEPS = [step("Take a before photo"), step("Book a body scan")];

const PARENT = {
  path: "goals/Get Jacked.md",
  title: "Get Jacked",
  status: "active",
  percent: 36,
  done: 4,
  total: 11,
  areas: ["fitness"],
  recent: 2,
  subgoals: [],
  decisions: [],
};

function SubgoalCard({ goal }: { goal: GoalRef }) {
  return (
    <a
      className={styles.card}
      href={`#/note/${goal.path}`}
      style={{ "--card-mix": mixGradient(goal.areas) } as CSSProperties}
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

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <GoalSection title={title}>
      <GoalText label={`Edit ${title}`} onEdit={() => {}}>
        {children}
      </GoalText>
    </GoalSection>
  );
}

function GoalPage({ count }: { count: number }) {
  const subs = SUBS.slice(0, count);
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
        <Section title="About">Put on 8 kg of muscle before the summer trip.</Section>
        <Section title="Why">I want to feel strong and stop my back from hurting.</Section>
        <GoalSection title="Subgoals" count={subs.length}>
          <div className={styles.grid}>
            {subs.map((g) => (
              <SubgoalCard key={g.path} goal={g} />
            ))}
          </div>
        </GoalSection>
        <GoalSection title="To-dos" count={OWN_STEPS.length}>
          <List variant="plain">
            {OWN_STEPS.map((s) => (
              <GoalStepRow
                key={s.text}
                step={s}
                goal={PARENT.title}
                subject=""
                showSubject={false}
              />
            ))}
          </List>
        </GoalSection>
      </div>
    </div>
  );
}

const meta = {
  title: "Mocks/Subgoals on a goal",
  component: GoalPage,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof GoalPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const B1aThreeSubgoals: Story = { name: "B1a Three subgoals", args: { count: 3 } };
export const B1bFourSubgoals: Story = { name: "B1b Four subgoals", args: { count: 4 } };
