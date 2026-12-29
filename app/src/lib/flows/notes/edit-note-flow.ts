import { copy } from "@/content/index.ts";
import { askEdit, type SheetEdit } from "@/lib/flows/save/kept-edit.ts";
import { saveOutcome } from "@/lib/flows/save/save-flow.ts";
import { editedNote } from "@/lib/notes/edited-note.ts";
import { isFileNote } from "@/lib/notes/file-results.ts";
import { linkChoices } from "@/lib/notes/link-choices.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { relatedOf, withRelated } from "@/lib/notes/related.ts";
import { tagsInText } from "@/lib/notes/tags-in-text.ts";
import { go } from "@/lib/platform/router.ts";
import { allNotes, getNote, putNotes } from "@/lib/storage/store.ts";
import { getConflict } from "@/lib/sync/conflict.ts";
import { queueNoteSave } from "@/lib/sync/edit-send.ts";
import type { NoteFields } from "@/lib/sync/write-payloads.ts";
import { newlyLinked } from "./linked-note.ts";

export function editsInSheet(note: StoredNote): boolean {
  return note.type === "Note" && !isFileNote(note);
}

async function fieldsOf(note: StoredNote, { start, next }: SheetEdit): Promise<NoteFields | null> {
  const picked = await newlyLinked(start.values.link, next.values.link);
  const title = next.title.trim();
  if (!picked && title === start.title && next.text === start.text) return null;
  return {
    body: picked ? withRelated({ path: note.path, body: next.text }, picked) : next.text,
    tags: tagsInText(note).tags,
    ...(title !== start.title && { title }),
    ...(picked && { related: picked.path }),
  };
}

async function showConflict(path: string) {
  if ((await getConflict(path)) && location.pathname !== noteHref(path)) go(noteHref(path));
}

async function saveFields(before: StoredNote, base: string, fields: NoteFields): Promise<void> {
  function restore() {
    return putNotes([before]);
  }

  const outcome = await saveOutcome(
    async () => {
      await putNotes([editedNote(before, fields)]);
      return queueNoteSave(before.path, base, fields);
    },
    copy.toast.savedTo(fields.title ?? before.title),
    false,
    restore,
  );
  if (outcome === "saved") return;
  await restore();
  await showConflict(before.path);
}

async function saveNote(note: StoredNote, edit: SheetEdit): Promise<void> {
  const before = (await getNote(note.path)) ?? note;
  const fields = await fieldsOf(note, edit);
  if (fields) await saveFields(before, edit.base, fields);
}

export async function setNoteDate(path: string, date: string): Promise<void> {
  const before = await getNote(path);
  if (before) await saveFields(before, before.hash, { body: before.body, tags: before.tags, date });
}

export async function linkNote(path: string, target: StoredNote): Promise<void> {
  const before = await getNote(path);
  if (!before) return;
  const body = withRelated(before, target);
  await saveFields(before, before.hash, { body, tags: before.tags, related: target.path });
}

export async function editNoteSheet(note: StoredNote): Promise<void> {
  const notes = await allNotes();
  const edit = await askEdit(
    note.path,
    {
      shape: "note",
      kindLabel: copy.common.note,
      path: note.path,
      notes,
      links: linkChoices(notes, note.path),
      fields: ["link"],
      hint: copy.notes.writeNote,
    },
    {
      title: note.title,
      text: tagsInText(note).text,
      values: { link: relatedOf(note, notes) },
    },
    note.hash,
  );
  if (edit) await saveNote(note, edit);
}
