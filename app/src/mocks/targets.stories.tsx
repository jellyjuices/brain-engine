import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import {
  CHORES,
  CHORES_ONLY,
  RUNGS_AFTER,
  RUNGS_NOW,
  TARGETS_WORDS as W,
  type Rung,
} from "./targets-data.ts";
import {
  AddTargetControl,
  AddTodoControl,
  Bar,
  ChoreRows,
  GoalFrame,
  LadderGoal,
  RuleLine,
  TodayGoal,
} from "./targets-goal.tsx";
import styles from "./targets-mock.module.css";
import { T5View, T6View, T7View, T8View } from "./targets-todos-views.tsx";

const meta = {
  title: "Mocks/Targets",
  parameters: { layout: "fullscreen" },
  globals: { viewport: { value: "phone", isRotated: false } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const T0Today: Story = {
  render: () => <TodayGoal rungs={RUNGS_NOW} chores={CHORES} />,
};

export const T1Ladder: Story = {
  render: () => <LadderGoal rungs={RUNGS_NOW} chores={CHORES} extra={<AddPair />} />,
};

function AddPair() {
  return (
    <>
      <AddTargetControl />
      <AddTodoControl />
    </>
  );
}

function HitSheet({ rung, onChoose }: { rung: Rung; onChoose?: (hit: boolean) => void }) {
  return (
    <div className={styles.sheet}>
      <SheetHead title={W.hitTitle} />
      <p className={styles.sheetBody}>{W.hitBody(rung.text)}</p>
      <SheetActions>
        <Button onClick={() => onChoose?.(true)}>{W.hitYes}</Button>
        <Button variant="outlined" onClick={() => onChoose?.(false)}>
          {W.hitNo}
        </Button>
      </SheetActions>
    </div>
  );
}

export const T2HitIt: Story = {
  render: () => {
    const next = RUNGS_NOW[1]!;
    return (
      <div className={styles.frame}>
        <p className={styles.label}>{W.step1}</p>
        <LadderGoal rungs={RUNGS_NOW} chores={[]} />
        <p className={styles.label}>{W.step2}</p>
        <HitSheet rung={next} />
        <p className={styles.label}>{W.step3}</p>
        <LadderGoal rungs={RUNGS_AFTER} chores={[]} gain={1} />
      </div>
    );
  },
};

export const T2HitItTry: Story = {
  render: () => <Try />,
};

function Try() {
  const [hit, setHit] = useState(false);
  const [asking, setAsking] = useState(false);
  const rungs = hit ? RUNGS_AFTER : RUNGS_NOW;
  const next = RUNGS_NOW[1]!;
  return (
    <LadderGoal
      rungs={rungs}
      chores={CHORES}
      gain={hit ? 1 : undefined}
      onHit={() => !hit && setAsking(true)}
      extra={
        asking && !hit ? (
          <HitSheet
            rung={next}
            onChoose={(yes) => {
              setHit(yes);
              setAsking(false);
            }}
          />
        ) : undefined
      }
    />
  );
}

export const T3Add: Story = {
  render: () => (
    <GoalFrame>
      <RuleLine />
      <section aria-label={W.addTarget}>
        <p className={styles.label}>{W.addTarget}</p>
        <p className={styles.addHint}>{W.addTargetHint}</p>
        <AddTargetControl />
      </section>
      <section aria-label={W.addTodo}>
        <p className={styles.label}>{W.addTodo}</p>
        <p className={styles.addHint}>{W.addTodoHint}</p>
        <AddTodoControl />
      </section>
    </GoalFrame>
  ),
};

export const T4NoTargets: Story = {
  render: () => (
    <GoalFrame>
      <Bar done={CHORES_ONLY.filter((c) => c.done).length} total={CHORES_ONLY.length} />
      <p className={styles.note}>{W.noTargetsNote}</p>
      <ChoreRows chores={CHORES_ONLY} />
      <AddPair />
    </GoalFrame>
  ),
};

export const T5TodosUnderTarget: Story = {
  name: "T5 To-dos under a target",
  render: () => <T5View />,
};

export const T6OpenRung: Story = {
  name: "T6 Open a rung",
  render: () => <T6View />,
};

export const T7AddToTarget: Story = {
  name: "T7 Add a to-do to a target",
  render: () => <T7View />,
};

export const T8HitWithOpen: Story = {
  name: "T8 Hit a target with open to-dos",
  render: () => <T8View />,
};
