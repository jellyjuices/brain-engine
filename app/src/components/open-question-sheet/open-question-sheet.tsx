import { ChatCircleTextIcon, CheckIcon, TrashIcon } from "@/components/icons/phosphor/index.ts";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";

type Pick = "answer" | "done" | "delete";

export function openQuestionSheet(text: string, canAnswer: boolean): Promise<Pick | null> {
  return openSheet<Pick>(text, (finish) => (
    <>
      <SheetHead title={text} />
      <MenuGroups
        groups={[
          [
            canAnswer && {
              id: "answer",
              icon: ChatCircleTextIcon,
              title: copy.line.answerInIntake,
              variant: "primary",
              chevron: true,
              onClick: () => finish("answer"),
            },
          ],
          [
            {
              id: "done",
              icon: CheckIcon,
              title: copy.common.done,
              onClick: () => finish("done"),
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
