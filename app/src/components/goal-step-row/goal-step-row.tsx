import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { TodoRow } from "@/components/todo-row/todo-row.tsx";
import { TodoRefRow } from "@/components/todo-row/todo-ref-row.tsx";
import { doneStep } from "@/flows/goal-flow.ts";
import type { GoalStep as Step } from "@shared/todos/index.ts";
import { stepTodo } from "@/lib/notes/goals.ts";
import { niceDate, noteHref } from "@/lib/notes/model.ts";
import { plainText } from "@/lib/notes/search.ts";
import { go } from "@/lib/platform/router.ts";

export interface GoalStepRowProps {
  step: Step;
  goal: string;
  subject: string;
  showSubject?: boolean;
}

export function GoalStepRow({ step, goal, subject, showSubject = false }: GoalStepRowProps) {
  const todo = step.done ? undefined : stepTodo(step, subject);
  if (todo)
    return (
      <TodoRefRow
        todo={todo}
        showSubject={showSubject}
        onTick={() => void doneStep(step, subject, goal)}
        onOpen={showSubject ? () => go(noteHref(step.path)) : undefined}
      />
    );
  const title = plainText(step.text);
  const date = step.done ? step.doneAt : step.due;
  return (
    <TodoRow
      title={title}
      start={
        <Checkbox
          checked={step.done}
          disabled={step.done}
          label={title}
          onCheckedChange={() => void doneStep(step, subject, goal)}
        />
      }
      tag={showSubject ? subject : undefined}
      when={date ? { label: niceDate(date), status: "due" } : undefined}
      checked={step.done}
      disabled={step.done}
    />
  );
}
