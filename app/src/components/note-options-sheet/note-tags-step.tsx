import { TagPicker } from "@/components/tag-picker/tag-picker.tsx";
import type { Finish } from "@/components/sheet/open-sheet.tsx";
import { copy } from "@/content/index.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { knownTags } from "@/lib/notes/tag-order.ts";
import { noteTags } from "@shared/tags/index.ts";
import type { NoteOptionsResult } from "./note-options-sheet.tsx";

export interface NoteTagsStepProps {
  note: StoredNote;
  finish: Finish<NoteOptionsResult>;
  back: () => void;
}

export function NoteTagsStep({ note, finish, back }: NoteTagsStepProps) {
  const notes = useNotes();
  if (notes === null) return null;

  return (
    <TagPicker
      title={copy.line.tags}
      tags={knownTags(notes)}
      picked={noteTags(note.body, note.tags).map((t) => t.word)}
      onBack={back}
      onSave={(picked) => finish({ kind: "tags", picked })}
    />
  );
}
