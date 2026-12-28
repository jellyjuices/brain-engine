import { fieldsOf, parseTodoLine } from "@shared/line/index.ts";
import { lineWithoutTag, lineWithTag, tagsInLine } from "@shared/tags/index.ts";
import { toast } from "@/components/toast/toast-store.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { clip } from "@/lib/notes/capture.ts";
import { plainText } from "@/lib/notes/search.ts";
import { filedLinesIn, withoutFiledLine } from "@/lib/notes/filed-line.ts";
import { getNote, putNotes } from "@/lib/storage/store.ts";
import { queueDeleteLine, queueMoveLine, queueTags } from "@/lib/sync/line-writes.ts";
import type { TodoRef } from "@/lib/sync/local-edit.ts";
import type { OutboxItem } from "@/lib/sync/outbox.ts";
import { todoRef } from "@/lib/notes/todos.ts";
import { saveFlow, type DoneToast } from "@/lib/flows/save/save-flow.ts";
import { keepTodoOpen } from "./todo-address.ts";
import { copy } from "@/content/index.ts";
import { tagChange } from "@/lib/notes/tag-order.ts";

export async function rawLineOf(todo: TodoRef): Promise<string | undefined> {
  const note = await getNote(todo.path);
  return note?.body.split("\n").find((l) => {
    const parsed = parseTodoLine(l);
    return !!parsed && fieldsOf(parsed).text === todo.text;
  });
}

async function saveRenaming(
  todo: TodoRef,
  now: string,
  write: () => Promise<OutboxItem>,
  done: string | DoneToast,
): Promise<boolean> {
  const saved = await saveFlow(write, done, true, async () => keepTodoOpen(now, todo.ref));
  if (saved) keepTodoOpen(todo.ref, now);
  return saved;
}

export async function moveLineTo(todo: TodoRef, into: StoredNote): Promise<boolean> {
  const line = await rawLineOf(todo);
  if (!line) {
    toast(copy.line.noRoom, { tone: "error" });
    return false;
  }
  return saveRenaming(
    todo,
    todoRef(into.path, todo.text),
    () => queueMoveLine(todo.path, line, into.path),
    { message: copy.line.moved(into.title), href: noteHref(into.path) },
  );
}

export async function deleteFiledLine(path: string, line: string): Promise<boolean> {
  const before = await getNote(path);
  const body = before && withoutFiledLine(before.body, line);
  const text = before && filedLinesIn(before.body).get(line)?.text;
  if (!before || body === undefined || text === undefined) {
    toast(copy.line.noRoom, { tone: "error" });
    return false;
  }
  await putNotes([{ ...before, body }]);
  return saveFlow(
    async () => {
      try {
        return await queueDeleteLine(path, line);
      } catch (error) {
        await putNotes([before]);
        throw error;
      }
    },
    { message: copy.toast.changeDeleted(clip(plainText(text))), tone: "deleted" },
    true,
    () => putNotes([before]),
  );
}

export async function tagLineTo(todo: TodoRef, picked: string[]): Promise<boolean> {
  const line = await rawLineOf(todo);
  if (!line) {
    toast(copy.line.noRoom, { tone: "error" });
    return false;
  }
  const had = tagsInLine(line).map((t) => t.word);
  const { add, remove } = tagChange(had, picked);
  if (add.length === 0 && remove.length === 0) return true;
  const tagged = parseTodoLine(add.reduce(lineWithTag, remove.reduce(lineWithoutTag, line)));
  return saveRenaming(
    todo,
    todoRef(todo.path, tagged ? fieldsOf(tagged).text : todo.text),
    () => queueTags(todo.path, line, add, remove),
    copy.line.tagsSaved,
  );
}
