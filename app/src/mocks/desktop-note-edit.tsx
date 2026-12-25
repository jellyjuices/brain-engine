import { useState } from "react";
import { useNotes } from "@/hooks/use-notes.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { back } from "@/lib/platform/router.ts";
import { changeOf, editorSampleOf } from "./desktop-note-data.ts";
import { saveStoryNote } from "./desktop-store.ts";
import { PageForm, type PageDraft } from "./editor-page-form.tsx";

function NoteForm({ note, notes }: { note: StoredNote; notes: StoredNote[] }) {
  const [sample] = useState(() => editorSampleOf(note, notes));
  const [draft, setDraft] = useState<PageDraft>({
    title: sample.title,
    text: sample.body,
    values: sample.values,
    targets: [],
  });

  function change(next: Partial<PageDraft>) {
    const now = { ...draft, ...next };
    setDraft(now);
    void saveStoryNote(note.path, {
      title: now.title,
      body: now.text,
      ...changeOf(note, notes, now.values),
    });
  }

  return (
    <PageForm
      sample={sample}
      layout="tiles"
      draft={draft}
      onChange={change}
      onClose={() => back(noteHref(note.path))}
    />
  );
}

export function DesktopNoteEdit({ path }: { path: string }) {
  const notes = useNotes();
  const note = notes?.find((one) => one.path === path);
  if (!notes || !note) return null;
  return <NoteForm key={path} note={note} notes={notes} />;
}
