import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useNotes } from "@/hooks/use-notes.ts";
import { pageKind } from "@/lib/notes/edit-page.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { introNames } from "@/lib/notes/note-intro.ts";
import { back, go } from "@/lib/platform/router.ts";
import { readDraft } from "@/lib/storage/drafts.ts";
import { editOrigin } from "@/lib/flows/notes/edit-flow.ts";
import { NoteEditor } from "./note-editor.tsx";
import type { KeptNote } from "./use-note-save.ts";
import { copy } from "@/content/index.ts";

export function NoteEdit({ note: opened }: { note: StoredNote }) {
  const [note] = useState(opened);
  const notes = useNotes();
  const [draft, setDraft] = useState<KeptNote | null | undefined>(undefined);

  useEffect(() => {
    void readDraft<KeptNote>(note.path).then((kept) => setDraft(kept ?? null));
  }, [note.path]);

  function close() {
    if (editOrigin.fromNote) back();
    else go(noteHref(note.path));
  }

  if (notes && draft !== undefined)
    return <NoteEditor note={note} notes={notes} draft={draft} onClose={close} />;
  return (
    <PageHeader
      kicker={pageKind(note)}
      saveState={copy.notes.saveState.open}
      title={introNames(note).title}
      onBack={close}
    />
  );
}
