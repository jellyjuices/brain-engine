import { ArrowsLeftRightIcon, PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Chip } from "@/components/chip/chip.tsx";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { LinkStep } from "@/components/picker-sheet/link-step.tsx";
import { noteItemsOf } from "@/components/picker-sheet/picker-sheet.tsx";
import { SubjectPickerBody } from "@/components/picker-sheet/subject-picker-sheet.tsx";
import { openSheet, type Finish } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";
import type { FiledLine } from "@/lib/notes/filed-line.ts";
import { niceDate, toStored, type StoredNote } from "@/lib/notes/model.ts";
import { isPickable } from "@/lib/notes/types.ts";

export type LineChoice = { kind: "edit" } | { kind: "delete" } | { kind: "move"; into: StoredNote };

interface LineSheetProps {
  note: StoredNote;
  notes: StoredNote[];
  line: FiledLine;
  canAdd: boolean;
  finish: Finish<LineChoice>;
}

function added(type: string, title: string): StoredNote {
  return toStored({ path: `new/${title}.md`, type, title, body: "# Notes" });
}

function LineSheet({ note, notes, line, canAdd, finish }: LineSheetProps) {
  const [moving, setMoving] = useState(false);
  const others = notes.filter((one) => isPickable(one) && one.path !== note.path);

  function back() {
    setMoving(false);
  }

  function move(into: StoredNote) {
    finish({ kind: "move", into });
  }

  if (moving && canAdd)
    return (
      <SubjectPickerBody
        title={copy.line.pickSubject}
        placeholder={copy.line.searchSubject}
        items={noteItemsOf(others)}
        onBack={back}
        onPick={(pick) => move("note" in pick ? pick.note : added(pick.type, pick.name))}
      />
    );
  if (moving) return <LinkStep notes={others} onBack={back} onPick={move} />;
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

export function lineSheet(props: Omit<LineSheetProps, "finish">): Promise<LineChoice | null> {
  return openSheet<LineChoice>(props.line.text, (finish) => (
    <LineSheet {...props} finish={finish} />
  ));
}
