import { fieldsOf, parseTodoLine } from "@shared/line/index.ts";
import { toast } from "@/components/toast/toast-store.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { getNote } from "@/lib/storage/store.ts";
import { queueMoveLine } from "@/lib/sync/line-writes.ts";
import type { TodoRef } from "@/lib/sync/local-edit.ts";
import { saveFlow } from "./save-flow.ts";
import { copy } from "@/content/index.ts";

async function rawLine(todo: TodoRef): Promise<string | undefined> {
  const note = await getNote(todo.path);
  return note?.body.split("\n").find((l) => {
    const parsed = parseTodoLine(l);
    return !!parsed && fieldsOf(parsed).text === todo.text;
  });
}

export async function moveLineTo(todo: TodoRef, into: StoredNote): Promise<boolean> {
  const line = await rawLine(todo);
  if (!line) {
    toast(copy.line.noRoom, { tone: "error" });
    return false;
  }
  return saveFlow(
    () => queueMoveLine(todo.path, line, into.path),
    { message: copy.line.moved(into.title), href: noteHref(into.path) },
    true,
  );
}
