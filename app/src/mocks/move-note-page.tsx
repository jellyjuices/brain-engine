import { DotsThreeIcon, PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { NoteIntro } from "@/components/facts/note-intro.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { NoteBody } from "@/screens/note/note-body.tsx";
import { NoteLinkedFrom } from "@/screens/note/note-linked-from.tsx";
import { MOVE_WORDS } from "./move-note-words.ts";

interface NotePageProps {
  note: StoredNote;
  notes: StoredNote[];
  split: boolean;
  onOptions: () => void;
}

function notInMock() {
  toast(MOVE_WORDS.notInMock);
}

export function MoveNotePage({ note, notes, split, onOptions }: NotePageProps) {
  return (
    <>
      <PageHeader
        onBack={split ? undefined : notInMock}
        action={
          <>
            {split && (
              <Button size="sm" variant="outlined" onClick={notInMock}>
                {copy.common.edit}
              </Button>
            )}
            <IconButton
              icon={PlusIcon}
              variant="secondary"
              label={copy.notes.addTo(note.title)}
              onClick={notInMock}
            />
            <IconButton icon={DotsThreeIcon} label={copy.notes.options} onClick={onOptions} />
          </>
        }
      />
      <NoteIntro note={note} notes={notes} />
      <NoteBody note={note} onEdit={notInMock} />
      <NoteLinkedFrom notes={notes} path={note.path} skip={new Set()} />
    </>
  );
}
