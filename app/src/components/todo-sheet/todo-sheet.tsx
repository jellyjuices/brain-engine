import { useState, type ReactNode } from "react";
import { openSheet, type Finish } from "@/components/sheet/open-sheet.tsx";
import { todayIso, type StoredNote } from "@/lib/notes/model.ts";
import type { Decision, TodoRef } from "@/lib/sync/local-edit.ts";
import { TodoResolveStep } from "./todo-resolve-step.tsx";
import { TodoDateStep } from "./todo-date-step.tsx";
import { TodoDoneMenu } from "./todo-done-menu.tsx";
import { TodoEditStep } from "./todo-edit-step.tsx";
import { TodoHoldStep } from "./todo-hold-step.tsx";
import { TodoMenu } from "./todo-menu.tsx";
import { TodoMoveStep } from "./todo-move-step.tsx";
import { TodoPriorityStep } from "./todo-priority-step.tsx";
import { TodoRepeatMenu } from "./todo-repeat-menu.tsx";
import { TodoTagsStep } from "./todo-tags-step.tsx";
import { TodoWaitingStep } from "./todo-waiting-step.tsx";
import type { TodoStepProps } from "./todo-menu.tsx";

export type SheetResult =
  | Decision
  | { kind: "open" }
  | { kind: "doneThenAdd"; happened?: string }
  | { kind: "moveLine"; into: StoredNote }
  | { kind: "tags"; picked: string[] };
export type Step =
  | "menu"
  | "doneMenu"
  | "edit"
  | "done"
  | "day"
  | "drop"
  | "hold"
  | "someone"
  | "something"
  | "move"
  | "tags"
  | "priority";

export interface TodoSheetProps {
  todo: TodoRef;
  start: Step;
  now: string;
  finish: Finish<SheetResult>;
}

const STEPS: Record<Step, (p: TodoStepProps, start: Step) => ReactNode> = {
  menu: (p) => <TodoMenu {...p} />,
  move: (p) => <TodoMoveStep {...p} />,
  tags: (p) => <TodoTagsStep {...p} />,
  priority: (p) => <TodoPriorityStep {...p} />,
  doneMenu: (p) => <TodoDoneMenu {...p} />,
  edit: (p, start) => <TodoEditStep {...p} back={start === "doneMenu" ? "doneMenu" : "menu"} />,
  day: (p) => <TodoDateStep {...p} />,
  hold: (p) => <TodoHoldStep {...p} />,
  someone: (p) => <TodoWaitingStep key="someone" {...p} kind="someone" />,
  something: (p) => <TodoWaitingStep key="something" {...p} kind="something" />,
  done: (p) => <TodoResolveStep key="done" {...p} step="done" />,
  drop: (p) => <TodoResolveStep key="drop" {...p} step="drop" />,
};

const REPEAT_STEPS: Step[] = ["menu", "doneMenu", "done"];

export function TodoSheet({ todo, start, now, finish }: TodoSheetProps) {
  const [step, setStep] = useState<Step>(start);
  const props: TodoStepProps = { todo, now, finish, show: setStep };
  if (todo.every !== undefined && todo.kind === "todo" && REPEAT_STEPS.includes(step))
    return <TodoRepeatMenu {...props} />;
  return STEPS[step](props, start);
}

export function todoSheet(
  todo: TodoRef,
  start: Step = "menu",
  now = todayIso(),
): Promise<SheetResult | null> {
  return openSheet<SheetResult>(todo.text, (finish) => (
    <TodoSheet todo={todo} start={start} now={now} finish={finish} />
  ));
}
