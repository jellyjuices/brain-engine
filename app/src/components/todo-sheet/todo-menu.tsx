import {
  ArrowsLeftRightIcon,
  HashIcon,
  InfoIcon,
  CalendarDotsIcon,
  CheckIcon,
  HourglassIcon,
  MoonStarsIcon,
  PencilSimpleIcon,
  TrashIcon,
} from "@/components/icons/phosphor/index.ts";
import type { Finish } from "@/components/sheet/open-sheet.tsx";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { outsideItems } from "@/components/outside/outside-items.ts";
import { useOutsideLink } from "@/components/outside/use-outside-link.ts";
import { PRIORITY_ICON } from "@/lib/notes/priority.ts";
import type { TodoRef } from "@/lib/sync/local-edit.ts";
import type { SheetResult, Step } from "./todo-sheet.tsx";
import { TodoSheetHeader } from "./todo-sheet-header.tsx";
import { copy } from "@/content/index.ts";

export interface TodoStepProps {
  todo: TodoRef;
  now: string;
  finish: Finish<SheetResult>;
  show: (step: Step) => void;
}

export function TodoMenu({ todo, now, finish, show }: TodoStepProps) {
  const isTodo = todo.kind !== "event";
  const { link, job } = useOutsideLink(todo.text);
  return (
    <>
      <TodoSheetHeader todo={todo} now={now} />
      <MenuGroups
        groups={[
          [
            {
              id: "done",
              icon: CheckIcon,
              title: copy.common.done,
              variant: "primary",
              chevron: true,
              onClick: () => show("done"),
            },
          ],
          link ? outsideItems(link, job, () => finish(null)) : [],
          [
            {
              id: "day",
              icon: CalendarDotsIcon,
              title: copy.todo.setDate,
              chevron: true,
              onClick: () => show("day"),
            },
            isTodo && {
              id: "priority",
              icon: PRIORITY_ICON,
              title: copy.priority.title,
              sub: copy.priority[todo.priority ?? "normal"],
              chevron: true,
              onClick: () => show("priority"),
            },
            isTodo && {
              id: "edit",
              icon: PencilSimpleIcon,
              title: copy.common.edit,
              chevron: true,
              onClick: () => finish({ kind: "openEdit" }),
            },
            isTodo && {
              id: "hold",
              icon: HourglassIcon,
              title: copy.todo.putOnHold,
              chevron: true,
              onClick: () => show("hold"),
            },
            isTodo && {
              id: "someday",
              icon: MoonStarsIcon,
              title: copy.todo.moveToSomeday,
              onClick: () => finish({ kind: "move", when: "someday" }),
            },
          ],
          [
            isTodo && {
              id: "tags",
              icon: HashIcon,
              title: copy.line.tags,
              chevron: true,
              onClick: () => show("tags"),
            },
            isTodo && {
              id: "move-line",
              icon: ArrowsLeftRightIcon,
              title: copy.line.move,
              chevron: true,
              onClick: () => show("move"),
            },
            {
              id: "open",
              icon: InfoIcon,
              title: copy.common.getDetails,
              chevron: true,
              onClick: () => finish({ kind: "open" }),
            },
          ],
          [
            {
              id: "drop",
              icon: TrashIcon,
              title: isTodo ? copy.common.delete : copy.todo.cancelEvent,
              variant: "danger",
              chevron: true,
              onClick: () => show("drop"),
            },
          ],
        ]}
      />
    </>
  );
}
