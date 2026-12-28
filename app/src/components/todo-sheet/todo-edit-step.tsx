import { isDay } from "@shared/todos/index.ts";
import type { EditValues } from "@/lib/notes/edit-draft.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { hasPriorityMark } from "@/lib/notes/priority.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import { copy } from "@/content/index.ts";
import { TodoDateStep } from "./todo-date-step.tsx";
import { TodoPriorityStep } from "./todo-priority-step.tsx";
import type { SheetResult } from "./todo-sheet.tsx";

export interface TodoEditStepProps {
  id: "when" | "priority";
  title: string;
  path: string;
  values: EditValues;
  onPick: (change: EditValues) => void;
  onBack: () => void;
}

export function TodoEditStep({ id, title, path, values, onPick, onBack }: TodoEditStepProps) {
  const { when, link, priority } = values;

  function finish(result: SheetResult | null) {
    if (result?.kind === "move") onPick({ when: result.when });
    else if (result?.kind === "priority") onPick({ priority: result.level });
    else onBack();
  }

  const Step = id === "priority" ? TodoPriorityStep : TodoDateStep;
  return (
    <Step
      todo={makeTodo({
        text: title,
        path,
        subject: link?.title ?? copy.common.note,
        due: isDay(when) || when === "someday" ? when : undefined,
        ...(hasPriorityMark(priority) && { priority }),
      })}
      now={todayIso()}
      finish={finish}
      show={onBack}
    />
  );
}
