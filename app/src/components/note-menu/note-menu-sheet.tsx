import { TrashIcon } from "@phosphor-icons/react";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";

export function noteMenuSheet(title: string): Promise<"delete" | null> {
  return openSheet<"delete">(title, (finish) => (
    <>
      <SheetHead title={title} />
      <MenuGroups
        groups={[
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
