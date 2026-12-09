import type { Meta, StoryObj } from "@storybook/react-vite";
import type { CSSProperties } from "react";
import { PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { GoalProgress } from "@/components/goal-progress/goal-progress.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { mixGradient } from "@/lib/design/area-mix.ts";
import type { GoalSummary } from "@shared/todos/index.ts";
import styles from "./goal-cards.module.css";

const goal = (title: string, done: number, total: number, areas: string[]): GoalSummary => ({
  path: `goals/${title}.md`,
  title,
  status: "active",
  percent: Math.round((done / total) * 100),
  done,
  total,
  areas,
  recent: done > 0 ? 1 : 0,
  subgoals: [],
  decisions: [],
});

const GOALS = [
  goal("Become an RMT", 1, 4, ["career"]),
  goal("Get Jacked", 5, 8, ["fitness", "health"]),
  goal("Pay off the car", 0, 6, ["money"]),
];

type Look = "leftGlow" | "edge" | "fill" | "ring";

function GoalsMock({ look }: { look: Look }) {
  return (
    <div style={{ maxWidth: "var(--layout-max-width)" }}>
      <PageHeader
        title="Goals"
        action={
          <Button variant="secondary" icon={PlusIcon}>
            Add goal
          </Button>
        }
      />
      <div className={styles.body}>
        {GOALS.map((g) => (
          <article
            key={g.path}
            className={`${styles.card} ${styles[look]}`}
            style={{ "--mix": mixGradient(g.areas), "--pct": `${g.percent}%` } as CSSProperties}
          >
            <h2 className={styles.title}>{g.title}</h2>
            <GoalProgress goal={g} />
          </article>
        ))}
      </div>
    </div>
  );
}

const meta = {
  title: "Mocks/Goal cards",
  component: GoalsMock,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof GoalsMock>;

export default meta;
type Story = StoryObj<typeof meta>;

export const A1LeftGlow: Story = { name: "A1 Left glow", args: { look: "leftGlow" } };
export const A2AreaEdge: Story = { name: "A2 Area edge", args: { look: "edge" } };
export const A3ProgressWash: Story = { name: "A3 Progress wash", args: { look: "fill" } };
export const A4AreaRing: Story = { name: "A4 Area ring", args: { look: "ring" } };
