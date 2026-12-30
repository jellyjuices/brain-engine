import { DotsThreeIcon, PlusIcon } from "@/components/icons/phosphor/index.ts";
import { requestAdd } from "@/components/add-panel/add-request.ts";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { copy } from "@/content/index.ts";
import { openNoteOptions } from "@/lib/flows/notes/note-tags-flow.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { isSubject } from "@/lib/notes/subject-card.ts";

export function NoteActions({ note }: { note: StoredNote }) {
  return (
    <>
      {isSubject(note) && (
        <IconButton
          icon={PlusIcon}
          variant="secondary"
          label={copy.notes.addTo(note.title)}
          onClick={() => requestAdd({ about: note.path, into: note.path, kinds: true })}
        />
      )}
      <IconButton
        icon={DotsThreeIcon}
        label={copy.notes.options}
        onClick={() => void openNoteOptions(note)}
      />
    </>
  );
}
