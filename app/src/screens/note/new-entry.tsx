import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import {
  blankEntry,
  keptEntry,
  saveEntry,
  type NewEntry,
} from "@/lib/flows/notes/new-entry-flow.ts";
import { back } from "@/lib/platform/router.ts";
import { NewEntryEditor } from "./new-entry-editor.tsx";

function close() {
  back("/add");
}

export function NewEntryScreen() {
  const notes = useNotes();
  const [opened, setOpened] = useState<{ entry: NewEntry; count: number }>();

  function open(entry: NewEntry) {
    setOpened((last) => ({ entry, count: (last?.count ?? 0) + 1 }));
  }

  useEffect(() => {
    void keptEntry().then(open);
  }, []);

  async function send(entry: NewEntry) {
    open(blankEntry());
    if (!(await saveEntry(entry))) open(entry);
  }

  if (!notes || !opened)
    return (
      <PageHeader kicker={copy.add.journal} saveState={copy.notes.saveState.open} onBack={close} />
    );
  return (
    <NewEntryEditor
      key={opened.count}
      start={opened.entry}
      notes={notes}
      onSend={(entry) => void send(entry)}
      onClose={close}
    />
  );
}
