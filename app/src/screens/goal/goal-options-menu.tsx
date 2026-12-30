import {
  BoxArrowDownIcon,
  CalendarBlankIcon,
  CheckIcon,
  HeartIcon,
  LinkIcon,
  PauseIcon,
  PencilSimpleIcon,
  TargetIcon,
  TextTIcon,
  TrashIcon,
} from "@/components/icons/phosphor/index.ts";
import type { GoalView } from "@shared/todos/index.ts";
import { MenuGroups, type MenuItem } from "@/components/list/menu-groups.tsx";
import type { Finish } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import type { GoalOption, GoalOptionStep } from "./goal-options-sheet.tsx";

interface GoalOptionsMenuProps {
  goal: GoalView;
  finish: Finish<GoalOption>;
  show: (step: GoalOptionStep) => void;
}

export function GoalOptionsMenu({ goal, finish, show }: GoalOptionsMenuProps) {
  const words = copy.goals.options;
  const isActive = goal.state === "active";

  const edits: MenuItem[] = [
    {
      id: "edit",
      icon: PencilSimpleIcon,
      title: copy.common.edit,
      onClick: () => finish({ kind: "edit" }),
    },
    {
      id: "why",
      icon: HeartIcon,
      title: goal.why.trim() ? words.editWhy : copy.goals.addWhy,
      onClick: () => finish({ kind: "why" }),
    },
    {
      id: "title",
      icon: TextTIcon,
      title: copy.goals.fields.name,
      onClick: () => finish({ kind: "title" }),
    },
    {
      id: "areas",
      icon: kindLook("area").icon,
      title: words.areas,
      chevron: true,
      onClick: () => show("areas"),
    },
    {
      id: "target",
      icon: TargetIcon,
      title: copy.goals.addTarget,
      onClick: () => finish({ kind: "target" }),
    },
    {
      id: "date",
      icon: CalendarBlankIcon,
      title: goal.when?.trim() ? words.editDate : words.setDate,
      chevron: true,
      onClick: () => show("date"),
    },
    {
      id: "link",
      icon: LinkIcon,
      title: words.link,
      chevron: true,
      onClick: () => show("link"),
    },
  ];

  return (
    <>
      <SheetHead title={goal.title} />
      <MenuGroups
        groups={[
          edits,
          [
            isActive && {
              id: "done",
              icon: CheckIcon,
              title: copy.common.done,
              onClick: () => finish({ kind: "done" }),
            },
            isActive && {
              id: "pause",
              icon: PauseIcon,
              title: words.pause,
              chevron: true,
              onClick: () => show("pause"),
            },
          ],
          [
            goal.state !== "archived" && {
              id: "archive",
              icon: BoxArrowDownIcon,
              title: words.archive,
              variant: "danger",
              onClick: () => finish({ kind: "archived" }),
            },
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
