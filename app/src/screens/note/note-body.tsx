import styles from "./note.module.css";
import type { MouseEvent } from "react";
import { Markdown } from "@/components/markdown/markdown.tsx";
import { FiledLineRow } from "@/components/todo-row/filed-line-row.tsx";
import { TodoRefRow } from "@/components/todo-row/todo-ref-row.tsx";
import {
  fieldsOf,
  LOOPS_HEADING,
  NOTES_HEADING,
  parseOpenLine,
  parseTodoLine,
  sectionRange,
} from "@shared/line/index.ts";
import { deleteFiledLine } from "@/lib/flows/todos/line-flow.ts";
import { openFiledLine } from "@/lib/flows/todos/note-line-move.ts";
import { filedLinesIn } from "@/lib/notes/filed-line.ts";
import { withoutGoalSection } from "@/lib/notes/goals.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import type { ListItem } from "@/lib/notes/markdown.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import type { Answer } from "@/lib/sync/answers-api.ts";
import { copy } from "@/content/index.ts";
import { NoteAnswers } from "./note-answers.tsx";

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

const LOG_HEADING = "# Intake log";

function aroundLog(body: string): [string, string] {
  const lines = body.split("\n");
  const range = sectionRange(lines, LOG_HEADING);
  if (!range) return [body, ""];
  return [lines.slice(0, range[0] - 1).join("\n"), lines.slice(range[1]).join("\n")];
}

export function NoteBody({
  note,
  answers,
  onEdit,
}: {
  note: StoredNote;
  answers?: Answer[];
  onEdit: () => void;
}) {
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
          onOpen={() => void openFiledLine(note, line, onEdit)}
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
  function text(src: string) {
    return (
      <div className={styles.bodyTap} onClick={(e) => tapToEdit(e, onEdit)}>
        {src.trim() ? (
          <Markdown
            src={src}
            path={note.path}
            renderTodo={renderTodo}
            isRow={(item) => filedOf(item) !== undefined}
          />
        ) : (
          <p className={styles.bodyEmpty}>{copy.notes.tapToType}</p>
        )}
      </div>
    );
  }
  if (!answers) return text(shown);
  const [before, after] = aroundLog(shown);
  return (
    <>
      {before.trim() && text(before)}
      <NoteAnswers path={note.path} answers={answers} />
      {after.trim() && text(after)}
    </>
  );
}
