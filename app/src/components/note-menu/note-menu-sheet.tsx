import { TrashIcon } from "@/components/icons/phosphor/index.ts";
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
              title: copy.common.delete,
              variant: "danger",
              onClick: () => finish("delete"),
            },
          ],
        ]}
      />
    </>
  ));
}
