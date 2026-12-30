import { PencilSimpleIcon, TrashIcon } from "@/components/icons/phosphor/index.ts";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";
import type { ChangeLine } from "@/lib/sync/changes-api.ts";

export function timelineSheet(line: ChangeLine): Promise<"edit" | "delete" | null> {
  return openSheet<"edit" | "delete">(line.text, (finish) => (
    <>
      <SheetHead title={line.text} />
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
