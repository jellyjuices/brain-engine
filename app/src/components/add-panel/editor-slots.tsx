import { TagChevronIcon } from "@phosphor-icons/react";
import { copy } from "@/content/index.ts";
import { AddToolbarButton } from "./add-toolbar-button.tsx";
import type { useAddPriority } from "./use-add-priority.ts";

type Priority = ReturnType<typeof useAddPriority>;

export function priorityButton(priority: Priority) {
  return (
    <AddToolbarButton
      icon={TagChevronIcon}
      label={copy.priority.title}
      pressed={priority.open || priority.value !== "normal"}
      onClick={priority.toggle}
    />
  );
}
