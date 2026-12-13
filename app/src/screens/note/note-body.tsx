import styles from "./note.module.css";
import type { MouseEvent } from "react";
import { Markdown } from "@/components/markdown/markdown.tsx";
import { FiledLineRow } from "@/components/todo-row/filed-line-row.tsx";
import { TodoRefRow } from "@/components/todo-row/todo-ref-row.tsx";
import { fieldsOf, LOOPS_HEADING, NOTES_HEADING, parseTodoLine } from "@shared/line/index.ts";
import { deleteFiledLine } from "@/flows/line-flow.ts";
import { filedLinesIn } from "@/lib/notes/filed-line.ts";
import { withoutGoalSection } from "@/lib/notes/goals.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import type { ListItem } from "@/lib/notes/markdown.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { parseOpenLine } from "@shared/line/index.ts";
import { copy } from "@/content/index.ts";

function isDropped(line: string) {
  const todo = parseTodoLine(line);
  return !!todo && !!fieldsOf(todo).dropped;
}

function isOpen(line: string) {
  return !!parseOpenLine(line);
}

const CONTROLS = "a, button, input, label, [role='button'], [role='checkbox'], [role='textbox']";

function tapToEdit(e: MouseEvent<HTMLDivElement>, onEdit: () => void) {
  if (e.target instanceof Element && e.target.closest(CONTROLS)) return;
  if (window.getSelection()?.toString()) return;
  onEdit();
}

export function NoteBody({ note, onEdit }: { note: StoredNote; onEdit: () => void }) {
  const filed = filedLinesIn(note.body);
  function filedOf(item: ListItem) {
    const plain = item.checked === undefined && item.level === 0 && !item.ordered;
    return plain && item.section === NOTES_HEADING.slice(2)
      ? filed.get(`- ${item.text}`)
      : undefined;
  }
  function renderTodo(item: ListItem) {
    const line = filedOf(item);
    if (line)
      return (
        <FiledLineRow
          path={note.path}
          date={line.date}
          text={line.text}
          onDelete={() => void deleteFiledLine(note.path, line.line)}
        />
      );
    if (item.section !== LOOPS_HEADING.slice(2)) return null;
    const parsed = parseTodoLine(`- [${item.checked ? "x" : " "}] ${item.text}`);
    if (!parsed) return null;
    const loop = fieldsOf(parsed);
    return (
      <TodoRefRow
        todo={makeTodo({
          text: loop.text,
          path: note.path,
          subject: note.title,
          due: loop.due,
          every: loop.every,
          priority: loop.priority,
        })}
        showSubject={false}
        done={loop.done}
        tickNow
      />
    );
  }
  const shown = withoutGoalSection(note.body)
    .split("\n")
    .filter((line) => !isDropped(line) && !isOpen(line))
    .join("\n");
  return (
    <div className={styles.bodyTap} onClick={(e) => tapToEdit(e, onEdit)}>
      {shown.trim() ? (
        <Markdown
          src={shown}
          path={note.path}
          renderTodo={renderTodo}
          isRow={(item) => filedOf(item) !== undefined}
        />
      ) : (
        <p className={styles.bodyEmpty}>{copy.notes.tapToAdd}</p>
      )}
    </div>
  );
}
