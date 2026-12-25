import { copy } from "@/content/index.ts";
import { sentence, str } from "@/lib/notes/facts.ts";
import { typeLook } from "@/lib/notes/kinds.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { introNames } from "@/lib/notes/note-intro.ts";
import { DESKTOP_WORDS } from "./desktop-words.ts";
import type { EditorSample, EditorValues, FieldId } from "./editor-data.ts";

const NO_LINK = ["Area", "Lens"];

function linkOf(note: StoredNote, notes: StoredNote[]) {
  const path = str(note.meta.link) || (note.area ? `areas/${note.area}.md` : "");
  const linked = notes.find((one) => one.path === path);
  return linked && { title: linked.title, type: linked.type };
}

function valuesOf(note: StoredNote, notes: StoredNote[]): EditorValues {
  return {
    when: str(note.meta.date).slice(0, 10) || undefined,
    link: linkOf(note, notes),
    tags: note.tags,
  };
}

function fieldsOf(note: StoredNote, values: EditorValues): FieldId[] {
  return [
    ...(note.type === "Journal" ? (["when"] as const) : []),
    ...(values.link && !NO_LINK.includes(note.type ?? "") ? (["link"] as const) : []),
    "tags",
  ];
}

export function noteSub(note: StoredNote): string {
  return [note.type ?? copy.common.note, note.description].filter(Boolean).join(" · ");
}

export function editorSampleOf(note: StoredNote, notes: StoredNote[]): EditorSample {
  const values = valuesOf(note, notes);
  return {
    kind: note.type === "Journal" ? "journal" : "note",
    editor: "page",
    shape: typeLook(note.type).shape,
    kindLabel: sentence(note.type ?? copy.common.note),
    title: introNames(note).title,
    body: note.body,
    hint: DESKTOP_WORDS.write(note.title),
    fields: fieldsOf(note, values),
    values,
  };
}

export function changeOf(
  note: StoredNote,
  notes: StoredNote[],
  { when, link, tags }: EditorValues,
): Partial<StoredNote> {
  const linked = link && notes.find((one) => one.title === link.title && one.type === link.type);
  return {
    tags: tags ?? note.tags,
    meta: { ...note.meta, ...(when && { date: when }), ...(linked && { link: linked.path }) },
  };
}
