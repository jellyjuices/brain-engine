import { fieldsOf, parseTodoLine } from "@shared/line/index.ts";
import { tagsInLine } from "@shared/tags/index.ts";
import { toast } from "@/components/toast/toast-store.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { clip } from "@/lib/notes/capture.ts";
import { plainText } from "@/lib/notes/search.ts";
import { filedLinesIn, withoutFiledLine } from "@/lib/notes/filed-line.ts";
import { rawLine, withoutLine } from "@/lib/notes/timeline.ts";
import type { ChangeLine } from "@/lib/sync/changes-api.ts";
import { getNote, putNotes } from "@/lib/storage/store.ts";
import { queueDeleteLine, queueMoveLine, queueTags } from "@/lib/sync/line-writes.ts";
import type { TodoRef } from "@/lib/sync/local-edit.ts";
import { saveFlow } from "./save-flow.ts";
import { copy } from "@/content/index.ts";
import { tagChange } from "@/lib/notes/tag-order.ts";

export async function rawLineOf(todo: TodoRef): Promise<string | undefined> {
  const note = await getNote(todo.path);
  return note?.body.split("\n").find((l) => {
    const parsed = parseTodoLine(l);
    return !!parsed && fieldsOf(parsed).text === todo.text;
  });
}

export async function moveLineTo(todo: TodoRef, into: StoredNote): Promise<boolean> {
  const line = await rawLineOf(todo);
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

async function dropLine(before: StoredNote, body: string, line: string, message: string) {
  await putNotes([{ ...before, body }]);
  return saveFlow(
    async () => {
      try {
        return await queueDeleteLine(before.path, line);
      } catch (error) {
        await putNotes([before]);
        throw error;
      }
    },
    { message, tone: "deleted" },
    true,
    () => putNotes([before]),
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
  return dropLine(before, body, line, copy.toast.changeDropped(clip(plainText(text))));
}

export async function deleteDatedLine(line: ChangeLine): Promise<boolean> {
  const before = await getNote(line.path);
  const raw = before && rawLine(before.body, line);
  const body = before && withoutLine(before.body, line);
  if (!before || raw === undefined || body === undefined) {
    toast(copy.line.noRoom, { tone: "error" });
    return false;
  }
  return dropLine(before, body, raw, copy.toast.changeToast.drop);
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
  return saveFlow(() => queueTags(todo.path, line, add, remove), copy.line.tagsSaved, true);
}
