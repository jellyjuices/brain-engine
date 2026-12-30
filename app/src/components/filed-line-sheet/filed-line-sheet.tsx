import {
  ArrowsLeftRightIcon,
  PencilSimpleIcon,
  TrashIcon,
} from "@/components/icons/phosphor/index.ts";
import { useState } from "react";
import { Chip } from "@/components/chip/chip.tsx";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { noteItemsOf } from "@/components/picker-sheet/picker-sheet.tsx";
import {
  SubjectPickerBody,
  type SubjectPick,
} from "@/components/picker-sheet/subject-picker-sheet.tsx";
import { openSheet, type Finish } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";
import type { FiledLine } from "@/lib/notes/filed-line.ts";
import { niceDate, type StoredNote } from "@/lib/notes/model.ts";
import { isPickable } from "@/lib/notes/types.ts";

export type LineChoice =
  { kind: "edit" } | { kind: "delete" } | { kind: "move"; pick: SubjectPick };

interface LineSheetProps {
  note: StoredNote;
  notes: StoredNote[];
  line: FiledLine;
  finish: Finish<LineChoice>;
}

function LineSheet({ note, notes, line, finish }: LineSheetProps) {
  const [moving, setMoving] = useState(false);
  if (moving)
    return (
      <SubjectPickerBody
        title={copy.line.pickSubject}
        placeholder={copy.line.searchSubject}
        items={noteItemsOf(notes, (one) => isPickable(one) && one.path !== note.path)}
        onBack={() => setMoving(false)}
        onPick={(pick) => finish({ kind: "move", pick })}
      />
    );
  return (
    <>
      <SheetHead
        title={line.text}
        context={
          <>
            <Chip label={note.title} />
            <Chip label={niceDate(line.date)} />
          </>
        }
      />
      <MenuGroups
        groups={[
          [
            {
              id: "edit",
              icon: PencilSimpleIcon,
              title: copy.common.edit,
              chevron: true,
              onClick: () => finish({ kind: "edit" }),
            },
            {
              id: "move",
              icon: ArrowsLeftRightIcon,
              title: copy.line.move,
              chevron: true,
              onClick: () => setMoving(true),
            },
          ],
          [
            {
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

export function filedLineSheet(props: Omit<LineSheetProps, "finish">): Promise<LineChoice | null> {
  return openSheet<LineChoice>(props.line.text, (finish) => (
    <LineSheet {...props} finish={finish} />
  ));
}
