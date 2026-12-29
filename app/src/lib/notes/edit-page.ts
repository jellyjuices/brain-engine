import { copy } from "@/content/index.ts";
import type { EditField } from "./edit-draft.ts";
import { typeWord } from "./kinds.ts";
import type { StoredNote } from "./model.ts";

const NO_LINK = ["Area", "Lens", "Capture"];

export function isSpoken(note: StoredNote): boolean {
  return typeof note.meta.audio === "string";
}

export function pageFields({ type = "" }: StoredNote): EditField[] {
  if (type === "Journal") return ["when", "link"];
  return NO_LINK.includes(type) ? [] : ["link"];
}

export function pageKind(note: StoredNote): string {
  const kind = typeWord(note.type) ?? copy.common.note;
  return isSpoken(note) ? copy.voice.spokenKind(kind) : kind;
}

export function pageHint(note: StoredNote): string {
  if (isSpoken(note)) return copy.notes.writeSaid;
  if (note.type === "Journal") return copy.notes.writeDay;
  const [firstName = note.title] = note.title.split(" ");
  return copy.notes.writeAbout(note.type === "Person" ? firstName : note.title);
}
