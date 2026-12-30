import { useState } from "react";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { copy } from "@/content/index.ts";
import { folderLook } from "@/lib/notes/kinds.ts";
import { linkCount } from "@/lib/notes/link-count.ts";
import { BrainItems } from "@/screens/brain/brain-items.tsx";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { DesktopSplit } from "@/shell/split/desktop-split.tsx";
import {
  linkingNotes,
  movedNote,
  OTHER_ITEMS,
  START_FOLDER,
  type SubjectFolder,
} from "./move-note-data.ts";
import { MoveNotePage } from "./move-note-page.tsx";
import { moveSheet } from "./move-note-sheet.tsx";
import { MOVE_WORDS } from "./move-note-words.ts";

function opens(title: string) {
  toast(MOVE_WORDS.opens(title));
}

export function MoveNoteFlow({ scenario }: { scenario: string }) {
  const [folder, setFolder] = useState<SubjectFolder>(START_FOLDER);
  const { split } = useDesktopLayout();
  const note = movedNote(folder);
  const notes = [note, ...(scenario === "none" ? [] : linkingNotes(folder))];

  function undo(from: SubjectFolder) {
    setFolder(from);
    toast(copy.toast.undone);
  }

  function move(from: SubjectFolder, to: SubjectFolder) {
    const place = copy.notes.folders[to];
    if (scenario === "taken") {
      toast(MOVE_WORDS.taken(note.title, place), {
        tone: "error",
        detail: MOVE_WORDS.takenDetail(note.title, place, copy.notes.folders[from]),
        action: { label: MOVE_WORDS.openOther, onClick: () => opens(note.title) },
      });
      return;
    }
    setFolder(to);
    const action = { label: copy.common.undo, onClick: () => undo(from) };
    if (scenario === "offline") {
      toast(copy.common.offlineSyncing, { tone: "offline", ms: 5000, action });
      return;
    }
    const count = linkCount(notes, note.path);
    toast(MOVE_WORDS.moved(note.title, place), {
      detail: count > 0 ? MOVE_WORDS.follow(count, note.title) : undefined,
      action,
    });
  }

  async function options() {
    const result = await moveSheet(note, folder);
    if (!result) return;
    if (result.kind === "move") move(folder, result.folder);
    else toast(MOVE_WORDS.notInMock);
  }

  const page = (
    <MoveNotePage note={note} notes={notes} split={split} onOptions={() => void options()} />
  );
  const rows = [
    ...OTHER_ITEMS[folder],
    { title: note.title, sub: note.description, path: note.path },
  ].sort((a, b) => a.title.localeCompare(b.title));

  return (
    <>
      {split ? (
        <DesktopSplit
          title={copy.nav.brain}
          list={
            <>
              <PageHeader title={copy.notes.folders[folder]} />
              <BrainItems
                items={rows}
                look={folderLook(folder)}
                target={(item) => ({
                  current: item.path === note.path,
                  onClick: () => opens(item.title),
                })}
              />
            </>
          }
          item={page}
          itemKey={note.path}
          itemLabel={note.title}
          picked
        />
      ) : (
        page
      )}
      <Toasts />
    </>
  );
}
