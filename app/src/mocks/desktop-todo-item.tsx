import { DotsThreeIcon } from "@phosphor-icons/react";
import { tagsInLine } from "@shared/tags/index.ts";
import { Button } from "@/components/button/button.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SubjectCard } from "@/components/subject-card/subject-card.tsx";
import type { Step } from "@/components/todo-sheet/todo-sheet.tsx";
import { copy } from "@/content/index.ts";
import { openTodo, tickTodo } from "@/flows/todo-flow.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { todayIso, type StoredNote } from "@/lib/notes/model.ts";
import { buildCard } from "@/lib/notes/subject-card.ts";
import { todoTitle } from "@/lib/notes/todo-title.ts";
import { goalOf, refOfTodo, type ViewTodo } from "@/lib/notes/todo-views.ts";
import { whenLabel } from "@/lib/notes/when-label.ts";
import { DESKTOP_WORDS } from "./desktop-words.ts";
import type { FieldId } from "./editor-data.ts";
import { fieldView } from "./editor-fields.ts";
import { EditorProperties } from "./editor-properties.tsx";

const PICKERS: Record<FieldId, Step> = {
  when: "day",
  link: "move",
  priority: "priority",
  tags: "tags",
  why: "menu",
};

function withoutTodo(note: StoredNote, text: string): StoredNote {
  const lines = note.body.split("\n");
  return { ...note, body: lines.filter((line) => !line.includes(`] ${text}`)).join("\n") };
}

export interface DesktopTodoItemProps {
  todo: ViewTodo;
  picked: boolean;
  onBack?: () => void;
}

export function DesktopTodoItem({ todo, picked, onBack }: DesktopTodoItemProps) {
  const notes = useNotes() ?? [];
  const now = todayIso();
  const ref = refOfTodo(todo);
  const goal = goalOf(todo);
  const note = notes.find((one) => one.path === todo.path);
  const when = whenLabel({ ...todo, waiting: todo.outcome === "waiting" }, now);
  const values = {
    link: { title: todo.noteTitle, type: note?.type },
    priority: todo.priority,
    tags: tagsInLine(todo.text).map((tag) => tag.word),
  };
  const fields = (["when", "link", "priority", "tags"] as const).map((id) => fieldView(id, values));
  return (
    <>
      <PageHeader
        kicker={picked ? copy.todo.words : copy.goals.nextTodo}
        title={todoTitle(todo.text)}
        sub={goal && DESKTOP_WORDS.toward(goal)}
        onBack={onBack}
        action={
          <>
            <Button size="sm" onClick={() => void tickTodo(ref, goal)}>
              {copy.todo.markDone}
            </Button>
            <IconButton
              icon={DotsThreeIcon}
              label={copy.notes.options}
              onClick={() => void openTodo(ref, "menu")}
            />
          </>
        }
      />
      <EditorProperties
        fields={fields.map((field) =>
          field.id === "when" ? { ...field, value: when?.label ?? copy.common.noDate } : field,
        )}
        layout="tiles"
        onOpen={(id) => void openTodo(ref, PICKERS[id])}
      />
      {note && <SubjectCard card={buildCard(notes, withoutTodo(note, todo.text), now)} heading />}
    </>
  );
}
