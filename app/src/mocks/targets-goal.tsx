import { PlusIcon } from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/button/button.tsx";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { List } from "@/components/list/list.tsx";
import { ProgressBar } from "@/components/progress-bar/progress-bar.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { TodoRow } from "@/components/todo-row/todo-row.tsx";
import { copy } from "@/content/index.ts";
import { GOAL_TITLE, TARGETS_WORDS, type Chore, type Rung } from "./targets-data.ts";
import { Ladder } from "./targets-ladder.tsx";
import styles from "./targets-mock.module.css";

export function Bar({ done, total, gain }: { done: number; total: number; gain?: number }) {
  return (
    <div className={styles.pad}>
      <ProgressBar
        label={GOAL_TITLE}
        showLabel={false}
        done={done}
        total={total}
        countLabel={copy.goals.count(done, total)}
        gain={gain}
        gainLabel={TARGETS_WORDS.gainLabel}
      />
    </div>
  );
}

export function ChoreRows({ chores }: { chores: Chore[] }) {
  return (
    <List variant="plain">
      {chores.map((chore) => (
        <TodoRow
          key={chore.title}
          title={chore.title}
          checked={chore.done}
          start={<Checkbox checked={chore.done} label={chore.title} />}
          when={chore.due ? { label: chore.due, status: "due" } : undefined}
        />
      ))}
    </List>
  );
}

export function RuleLine() {
  return (
    <div className={styles.ruleWrap}>
      <p className={styles.rule}>{TARGETS_WORDS.rule}</p>
    </div>
  );
}

function TargetField() {
  const [text, setText] = useState("");
  return (
    <div className={styles.addField}>
      <TextField
        label={TARGETS_WORDS.addTarget}
        hideLabel
        placeholder={TARGETS_WORDS.targetPlaceholder}
        value={text}
        onChange={setText}
      />
      <IconButton
        icon={PlusIcon}
        label={TARGETS_WORDS.addTarget}
        variant="secondary"
        disabled={text.trim() === ""}
      />
    </div>
  );
}

export function AddTodoControl() {
  return (
    <div className={styles.add}>
      <Button variant="outlined" icon={PlusIcon} block>
        {TARGETS_WORDS.addTodo}
      </Button>
    </div>
  );
}

export function AddTargetControl() {
  return <TargetField />;
}

export function TodayGoal({ rungs, chores }: { rungs: Rung[]; chores: Chore[] }) {
  const all = rungs.length + chores.length;
  const done = rungs.filter((r) => r.doneAt).length + chores.filter((c) => c.done).length;
  return (
    <GoalFrame>
      <Bar done={done} total={all} />
      <section aria-label={copy.goals.todos}>
        <SectionHeader title={copy.goals.todos} count={chores.length} />
        <ChoreRows chores={chores} />
        <AddTodoControl />
      </section>
      <section aria-label={copy.goals.targets}>
        <SectionHeader title={copy.goals.targets} count={rungs.length} />
        <List variant="plain">
          {rungs.map((rung) => (
            <TodoRow
              key={rung.text}
              title={rung.text}
              checked={Boolean(rung.doneAt)}
              start={<Checkbox checked={Boolean(rung.doneAt)} label={rung.text} />}
              when={rung.doneAt ? { label: rung.doneAt, status: "due" } : undefined}
            />
          ))}
        </List>
        <TargetField />
      </section>
    </GoalFrame>
  );
}

export function GoalFrame({ children }: { children: ReactNode }) {
  return (
    <div className={styles.frame}>
      <h1 className={styles.title}>{GOAL_TITLE}</h1>
      <div className={styles.body}>{children}</div>
    </div>
  );
}

export function LadderGoal({
  rungs,
  chores,
  onHit,
  gain,
  extra,
}: {
  rungs: Rung[];
  chores: Chore[];
  onHit?: (rung: Rung) => void;
  gain?: number;
  extra?: ReactNode;
}) {
  const done = rungs.filter((r) => r.doneAt).length;
  return (
    <GoalFrame>
      <Bar done={done} total={rungs.length} gain={gain} />
      <section aria-label={copy.goals.targets}>
        <SectionHeader title={copy.goals.targets} count={rungs.length} />
        <Ladder rungs={rungs} onHit={onHit} />
      </section>
      {chores.length > 0 && (
        <>
          <RuleLine />
          <section aria-label={copy.goals.todos}>
            <SectionHeader title={copy.goals.todos} count={chores.length} />
            <ChoreRows chores={chores} />
          </section>
        </>
      )}
      {extra}
    </GoalFrame>
  );
}
