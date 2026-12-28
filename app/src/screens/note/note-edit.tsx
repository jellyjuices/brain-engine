import { useEffect, useState, type ReactNode } from "react";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useNotes } from "@/hooks/use-notes.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { back, go } from "@/lib/platform/router.ts";
import { readDraft } from "@/lib/storage/drafts.ts";
import { editOrigin } from "@/lib/flows/notes/edit-flow.ts";
import { NoteEditor } from "./note-editor.tsx";
import type { EditDraft } from "./use-note-save.ts";
import { copy } from "@/content/index.ts";

export function NoteEdit({ note: opened, children }: { note: StoredNote; children?: ReactNode }) {
  const [note] = useState(opened);
  const notes = useNotes();
  const [draft, setDraft] = useState<EditDraft | null | undefined>(undefined);

  useEffect(() => {
    void readDraft<EditDraft>(note.path).then((kept) => setDraft(kept ?? null));
  }, [note.path]);

  function close() {
    if (editOrigin.fromNote) back();
    else go(noteHref(note.path));
  }

  if (notes && draft !== undefined)
    return (
      <NoteEditor note={note} notes={notes} draft={draft} onClose={close}>
        {children}
      </NoteEditor>
    );
  return (
    <>
      <PageHeader kicker={copy.common.edit} onBack={close} />
      {children}
    </>
  );
}
