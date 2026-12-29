import { loopsIn, type ReadLoop } from "@shared/todos/index.ts";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { newlyLinked } from "@/lib/flows/notes/linked-note.ts";
import { askEdit, type SheetEdit } from "@/lib/flows/save/kept-edit.ts";
import { saveOutcome } from "@/lib/flows/save/save-flow.ts";
import type { EditDraft, EditField } from "@/lib/notes/edit-draft.ts";
import { linkChoices } from "@/lib/notes/link-choices.ts";
import { noteHref, todayIso, type StoredNote } from "@/lib/notes/model.ts";
import { linkOfTodo } from "@/lib/notes/properties.ts";
import { todoTitle } from "@/lib/notes/todo-title.ts";
import { todoRef } from "@/lib/notes/todos.ts";
import { allNotes, getNote, putNotes } from "@/lib/storage/store.ts";
import type { TodoRef } from "@/lib/sync/local-edit.ts";
import { applyTodoEdit, type TodoEdit } from "@/lib/sync/todo-edit.ts";
import { queueTodoEdit } from "@/lib/sync/todo-edit-send.ts";
import { keepTodoOpen } from "./todo-address.ts";

const OPEN_FIELDS: EditField[] = ["when", "link", "priority"];

function draftOf(loop: ReadLoop, home: StoredNote | undefined): EditDraft {
  return {
    title: loop.text,
    text: "",
    values: {
      when: loop.due ?? loop.outcome,
      link: linkOfTodo(loop, home),
      priority: loop.priority ?? "normal",
    },
  };
}

async function changesOf({ start, next }: SheetEdit): Promise<TodoEdit> {
  const was = start.values;
  const { when, link, priority } = next.values;
  const title = next.title.trim();
  const linked = await newlyLinked(was.link, link);
  return {
    ...(title !== start.title && { text: title }),
    ...(when !== was.when && { when }),
    ...(priority !== was.priority && { priority }),
    ...(linked && (linked.type === "Goal" ? { toward: linked } : { into: linked })),
  };
}

function planSave(todo: TodoRef, edit: TodoEdit, home: StoredNote | undefined) {
  const after = home && applyTodoEdit(home, todo.text, edit, todayIso());
  if (!after) {
    const { path, ref } = todo;
    return { before: [], notes: [], path, text: edit.text ?? todo.text, ref };
  }
  const before = edit.into ? [home, edit.into] : [home];
  return { ...after, before, ref: todoRef(after.path, after.text) };
}

async function saveTodo(todo: TodoRef, edit: TodoEdit): Promise<void> {
  const home = await getNote(todo.path);
  const { before, notes, path, text, ref } = planSave(todo, edit, home);
  if (home && notes[0]?.body === home.body) return;

  async function restore() {
    await putNotes(before);
    keepTodoOpen(ref, todo.ref);
  }

  const outcome = await saveOutcome(
    async () => {
      await putNotes(notes);
      keepTodoOpen(todo.ref, ref);
      return queueTodoEdit(todo.ref, edit);
    },
    {
      message: copy.toast.savedTo(todoTitle(text)),
      ...(path !== todo.path && { href: noteHref(path) }),
    },
    true,
    restore,
  );
  if (outcome !== "saved") await restore();
}

function loopOf(todo: TodoRef, home: StoredNote | undefined): ReadLoop | undefined {
  if (!home) {
    const { path, subject: noteTitle, text, due, every, priority } = todo;
    return { path, noteTitle, text, due, every, priority, done: false };
  }
  const same = loopsIn(home).filter((loop) => loop.text === todo.text);
  return same.find((loop) => !loop.done) ?? same[0];
}

export async function editTodo(todo: TodoRef): Promise<void> {
  const notes = await allNotes();
  const home = notes.find((note) => note.path === todo.path);
  const loop = loopOf(todo, home);
  if (!loop) {
    toast(copy.line.noRoom, { tone: "error" });
    return;
  }
  const edit = await askEdit(
    todo.ref,
    {
      shape: "todo",
      kindLabel: copy.add.todo,
      path: todo.path,
      notes,
      links: linkChoices(notes, todo.path),
      fields: loop.done ? [] : OPEN_FIELDS,
    },
    draftOf(loop, home),
    home?.hash ?? "",
  );
  if (!edit) return;
  const changes = await changesOf(edit);
  if (Object.keys(changes).length > 0) await saveTodo(todo, changes);
}
