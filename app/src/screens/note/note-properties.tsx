import { PropertyList } from "@/components/property-list/property-list.tsx";
import { linkNote, setNoteDate } from "@/lib/flows/notes/edit-note-flow.ts";
import type { EditField } from "@/lib/notes/edit-draft.ts";
import { pageFields } from "@/lib/notes/edit-page.ts";
import { str } from "@/lib/notes/facts.ts";
import { linkChoices } from "@/lib/notes/link-choices.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { editProperty } from "@/lib/notes/properties.ts";
import { relatedOf } from "@/lib/notes/related.ts";
import { pickLinked, pickPastDay } from "./pick-field.tsx";

export function NoteProperties({ note, notes }: { note: StoredNote; notes: StoredNote[] }) {
  const link = relatedOf(note, notes);
  const day = str(note.meta.date).slice(0, 10) || undefined;
  const fields = pageFields(note).filter((id) => id !== "link" || link);

  async function openField(id: EditField) {
    if (id === "when") {
      const date = await pickPastDay(day);
      if (date && date !== day) await setNoteDate(note.path, date);
      return;
    }
    const picked = await pickLinked(linkChoices(notes, note.path));
    if (picked && picked.path !== link?.path) await linkNote(note.path, picked);
  }

  return (
    <PropertyList
      properties={fields.map((id) => editProperty(id, { when: day, link }))}
      onOpen={(id) => void openField(id)}
    />
  );
}
