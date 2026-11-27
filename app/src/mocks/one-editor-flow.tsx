import { useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";
import { linksAsNames, namesAsLinks } from "./mock-links.ts";
import { MockFrame } from "./mock-frame.tsx";
import { MOCK_NOTES, mockNoteAt } from "./one-editor-data.ts";
import { PageEditor, type PageSaved } from "./page-editor.tsx";
import { PageRead } from "./page-read.tsx";

function same(a: StoredNote, b: StoredNote) {
  return a.body === b.body && a.tags.join("\n") === b.tags.join("\n");
}

export function OneEditorFlow({ path, wide = false }: { path: string; wide?: boolean }) {
  const [page, setPage] = useState(() => mockNoteAt(path));
  const [editing, setEditing] = useState(true);
  const [round, setRound] = useState(0);
  const seed = linksAsNames(page.body, page.path, MOCK_NOTES);

  function save({ text, names, tags }: PageSaved) {
    const before = page;
    const next = { ...page, body: namesAsLinks(text, page.path, names, MOCK_NOTES), tags };
    setEditing(false);
    if (same(next, before)) return;
    setPage(next);
    toast(copy.toast.savedTo(page.title), {
      actions: [{ label: copy.common.undo, onClick: () => setPage(before) }],
    });
  }

  function edit() {
    setRound(round + 1);
    setEditing(true);
  }

  return (
    <MockFrame wide={wide} editing={editing}>
      {editing ? (
        <PageEditor key={round} note={page} seed={seed.text} names={seed.names} onLeave={save} />
      ) : (
        <PageRead note={page} onEdit={edit} />
      )}
    </MockFrame>
  );
}
