import {
  ArrowsLeftRightIcon,
  HashIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import type { Finish } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";
import { canDeleteNote } from "@/lib/flows/notes/delete-note-flow.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import type { NoteOptionsResult } from "./note-options-sheet.tsx";

export interface NoteOptionsMenuProps {
  note: StoredNote;
  finish: Finish<NoteOptionsResult>;
  showTags: () => void;
  onMove?: () => void;
}

export function NoteOptionsMenu({ note, finish, showTags, onMove }: NoteOptionsMenuProps) {
  return (
    <>
      <SheetHead title={note.title} />
      <MenuGroups
        groups={[
          [
            {
              id: "edit",
              icon: PencilSimpleIcon,
              title: copy.common.edit,
              onClick: () => finish({ kind: "edit" }),
            },
            {
              id: "add",
              icon: PlusIcon,
              title: copy.notes.addNote,
              onClick: () => finish({ kind: "add" }),
            },
            !!onMove && {
              id: "move",
              icon: ArrowsLeftRightIcon,
              title: copy.line.move,
              chevron: true,
              onClick: onMove,
            },
            {
              id: "tags",
              icon: HashIcon,
              title: copy.line.tags,
              chevron: true,
              onClick: showTags,
            },
          ],
          [
            canDeleteNote(note) && {
              id: "delete",
              icon: TrashIcon,
              title: copy.common.delete,
              variant: "danger",
              onClick: () => finish({ kind: "delete" }),
            },
          ],
        ]}
      />
    </>
  );
}
