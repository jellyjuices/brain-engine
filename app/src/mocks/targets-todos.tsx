import { CaretDownIcon, CaretRightIcon, PlusIcon } from "@phosphor-icons/react";
import clsx from "clsx";
import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { TARGETS_WORDS as W } from "./targets-data.ts";
import { Bar, ChoreRows, GoalFrame, RuleLine } from "./targets-goal.tsx";
import { TODOS_WORDS as T, type TodoRung } from "./targets-todos-data.ts";
import styles from "./targets-mock.module.css";

interface RungProps {
  rung: TodoRung;
  isNext: boolean;
  open: boolean;
  onToggle: () => void;
  onHit?: () => void;
  hint?: string;
}

function Mark({ done, isNext, text }: { done: boolean; isNext: boolean; text: string }) {
  if (done) return <Checkbox checked label={text} />;
  return <span className={isNext ? styles.ring : styles.dot} />;
}

export function AddRow({ hint, onHit }: { hint?: string; onHit?: () => void }) {
  return (
    <div className={styles.addRow}>
      <div className={styles.addButtons}>
        <Button variant="outlined" size="sm" icon={PlusIcon}>
          {T.addInRung}
        </Button>
        {onHit && (
          <Button size="sm" onClick={onHit}>
            {W.hitYes}
          </Button>
        )}
      </div>
      {hint && <p className={styles.landing}>{hint}</p>}
    </div>
  );
}

function RungItem({ rung, isNext, open, onToggle, onHit, hint }: RungProps) {
  const done = Boolean(rung.doneAt);
  const tone = done ? styles.isDone : isNext ? styles.isNext : styles.isLater;
  const shown = done
    ? T.doneCount(rung.todos.length)
    : isNext
      ? undefined
      : T.count(rung.todos.length);
  return (
    <li className={styles.group}>
      <button
        type="button"
        className={clsx(styles.head, tone)}
        aria-expanded={open}
        onClick={onToggle}
      >
        <span className={styles.mark}>
          <Mark done={done} isNext={isNext} text={rung.text} />
        </span>
        <span className={styles.text}>{rung.text}</span>
        {done && <span className={styles.date}>{rung.doneAt}</span>}
        {isNext && <span className={styles.nextTag}>{W.next}</span>}
        {!open && shown && <span className={styles.count}>{shown}</span>}
        <Icon icon={open ? CaretDownIcon : CaretRightIcon} />
      </button>
      {open && (
        <div className={styles.todos}>
          <ChoreRows chores={rung.todos} />
          {!done && <AddRow hint={hint} onHit={onHit} />}
        </div>
      )}
    </li>
  );
}

export interface TodoGoalProps {
  rungs: TodoRung[];
  loose: { title: string; done?: boolean; due?: string }[];
  open?: string[];
  showRule?: boolean;
  gain?: number;
  rungHint?: string;
  looseHint?: string;
  onHit?: () => void;
  extra?: React.ReactNode;
}

export function TodoGoal(props: TodoGoalProps) {
  const { rungs, loose, showRule, gain, rungHint, looseHint, onHit, extra } = props;
  const [open, setOpen] = useState<string[]>(props.open ?? []);
  const next = rungs.findIndex((rung) => !rung.doneAt);
  const done = rungs.filter((rung) => rung.doneAt).length;
  function toggle(text: string) {
    setOpen((list) => (list.includes(text) ? list.filter((t) => t !== text) : [...list, text]));
  }
  return (
    <GoalFrame>
      <Bar done={done} total={rungs.length} gain={gain} />
      {showRule && <RuleLine />}
      <section aria-label={copy.goals.targets}>
        <SectionHeader title={copy.goals.targets} count={rungs.length} />
        <ol className={styles.ladder} aria-label={copy.goals.targets}>
          {rungs.map((rung, i) => (
            <RungItem
              key={rung.text}
              rung={rung}
              isNext={i === next}
              open={open.includes(rung.text)}
              onToggle={() => toggle(rung.text)}
              onHit={i === next ? onHit : undefined}
              hint={rungHint && i === next ? rungHint : undefined}
            />
          ))}
        </ol>
      </section>
      {extra}
      {loose.length > 0 && (
        <section aria-label={T.loose}>
          <SectionHeader title={T.loose} count={loose.length} />
          <p className={styles.addHint}>{T.looseHint}</p>
          <ChoreRows chores={loose} />
          <div className={styles.add}>
            <Button variant="outlined" size="sm" icon={PlusIcon}>
              {W.addTodo}
            </Button>
            {looseHint && <p className={styles.landing}>{looseHint}</p>}
          </div>
        </section>
      )}
    </GoalFrame>
  );
}
