import { TodoDateStep } from "@/components/todo-sheet/todo-date-step.tsx";
import { TodoPriorityStep } from "@/components/todo-sheet/todo-priority-step.tsx";
import type { SheetResult } from "@/components/todo-sheet/todo-sheet.tsx";
import { copy } from "@/content/index.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { hasPriorityMark } from "@/lib/notes/priority.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import type { EditorValues, FieldId } from "./editor-data.ts";
import { LinkStep, TagsStep } from "./editor-pickers.tsx";

export function SheetFieldStep({
  id,
  title,
  values,
  onPick,
  onBack,
}: {
  id: FieldId;
  title: string;
  values: EditorValues;
  onPick: (change: EditorValues) => void;
  onBack: () => void;
}) {
  if (id === "tags") return <TagsStep values={values} onPick={onPick} onBack={onBack} />;
  if (id === "link")
    return <LinkStep own={title} values={values} onPick={onPick} onBack={onBack} />;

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
        path: "mock/editor.md",
        subject: values.link?.title ?? copy.common.note,
        due: values.when,
        ...(hasPriorityMark(values.priority) && { priority: values.priority }),
      })}
      now={todayIso()}
      finish={finish}
      show={onBack}
    />
  );
}
