import { useState } from "react";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { NoteOptionsMenu } from "@/components/note-options-sheet/note-options-menu.tsx";
import type { NoteOptionsResult } from "@/components/note-options-sheet/note-options-sheet.tsx";
import { openSheet, type Finish } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";
import { folderLook } from "@/lib/notes/kinds.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { SUBJECT_FOLDERS, type SubjectFolder } from "./move-note-data.ts";
import { MOVE_WORDS } from "./move-note-words.ts";

type MoveSheetResult = NoteOptionsResult | { kind: "move"; folder: SubjectFolder };

interface MoveSheetProps {
  note: StoredNote;
  from: SubjectFolder;
  finish: Finish<MoveSheetResult>;
}

function MoveSheet({ note, from, finish }: MoveSheetProps) {
  const [step, setStep] = useState<"menu" | "move">("menu");
  if (step === "menu")
    return (
      <NoteOptionsMenu
        note={note}
        finish={finish}
        showTags={() => finish({ kind: "tags", picked: [] })}
        onMove={() => setStep("move")}
      />
    );
  return (
    <>
      <SheetHead title={MOVE_WORDS.pickTitle(note.title)} onBack={() => setStep("menu")} />
      <MenuGroups
        groups={[
          SUBJECT_FOLDERS.map((folder) => ({
            id: folder,
            ...folderLook(folder),
            title: copy.notes.folders[folder],
            selected: folder === from,
            onClick: () => finish(folder === from ? null : { kind: "move", folder }),
          })),
        ]}
      />
    </>
  );
}

export function moveSheet(note: StoredNote, from: SubjectFolder): Promise<MoveSheetResult | null> {
  return openSheet<MoveSheetResult>(note.title, (finish) => (
    <MoveSheet note={note} from={from} finish={finish} />
  ));
}
