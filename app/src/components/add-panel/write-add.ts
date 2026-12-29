import { addTodo } from "@/lib/flows/add/add-flow.ts";
import { saveJournal, saveNote } from "@/lib/flows/add/create-flow.ts";
import { todayIso, type StoredNote } from "@/lib/notes/model.ts";
import type { EditorSaved } from "./add-editor.tsx";
import type { Mode } from "./add-mode.ts";
import type { AddRequest } from "./add-request.ts";

export interface AddPlace {
  mode: Mode;
  target: AddRequest | null;
  about: StoredNote | null;
}

function writeNote(text: string, subject: StoredNote, date: string, target: AddRequest | null) {
  if (target?.save) return target.save(text);
  return saveNote(text, subject, date, target?.saved?.(subject.title));
}

export function writeAdd(saved: EditorSaved, { mode, target, about }: AddPlace) {
  const { text, date, recording } = saved;
  if (mode === "todo") return addTodo({ ...saved, into: target?.into, from: target?.from });
  const day = date ?? todayIso();
  if (mode === "note" && about) return writeNote(text, about, day, target);
  const linked = target?.into && { about: target.into };
  return saveJournal({ title: "", text, date: day, ...linked }, recording);
}
