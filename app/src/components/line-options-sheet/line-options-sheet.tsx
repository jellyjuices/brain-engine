import { PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";

export type LineOption = "edit" | "delete";

export function lineOptionsSheet(title: string): Promise<LineOption | null> {
  return openSheet<LineOption>(title, (finish) => (
    <>
      <SheetHead title={title} />
      <MenuGroups
        groups={[
          [
            {
              id: "edit",
              icon: PencilSimpleIcon,
              title: copy.common.edit,
              onClick: () => finish("edit"),
            },
          ],
          [
            {
              id: "delete",
              icon: TrashIcon,
              title: copy.notes.delete,
              variant: "danger",
              onClick: () => finish("delete"),
            },
          ],
        ]}
      />
    </>
  ));
}
