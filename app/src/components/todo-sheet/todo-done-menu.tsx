import {
  ArrowCounterClockwiseIcon,
  PencilSimpleIcon,
  TrashIcon,
} from "@/components/icons/phosphor/index.ts";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import type { TodoStepProps } from "./todo-menu.tsx";
import { TodoSheetHeader } from "./todo-sheet-header.tsx";
import { copy } from "@/content/index.ts";

export function TodoDoneMenu({ todo, now, finish }: TodoStepProps) {
  return (
    <>
      <TodoSheetHeader todo={todo} now={now} />
      <MenuGroups
        groups={[
          [
            {
              id: "reopen",
              icon: ArrowCounterClockwiseIcon,
              title: copy.todo.notDone,
              variant: "primary",
              onClick: () => finish({ kind: "reopen" }),
            },
            {
              id: "edit",
              icon: PencilSimpleIcon,
              title: copy.common.edit,
              chevron: true,
              onClick: () => finish({ kind: "openEdit" }),
            },
          ],
          [
            {
              id: "drop",
              icon: TrashIcon,
              title: copy.common.delete,
              variant: "danger",
              onClick: () => finish({ kind: "drop" }),
            },
          ],
        ]}
      />
    </>
  );
}
