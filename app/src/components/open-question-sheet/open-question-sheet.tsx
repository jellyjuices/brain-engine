import { CheckIcon, TrashIcon } from "@phosphor-icons/react";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";

export function openQuestionSheet(text: string): Promise<"done" | "delete" | null> {
  return openSheet<"done" | "delete">(text, (finish) => (
    <>
      <SheetHead title={text} />
      <MenuGroups
        groups={[
          [
            {
              id: "done",
              icon: CheckIcon,
              title: copy.line.markDone,
              onClick: () => finish("done"),
            },
          ],
          [
            {
              id: "delete",
              icon: TrashIcon,
              title: copy.line.deleteQuestion,
              variant: "danger",
              onClick: () => finish("delete"),
            },
          ],
        ]}
      />
    </>
  ));
}
