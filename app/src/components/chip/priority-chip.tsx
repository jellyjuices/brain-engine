import { copy } from "@/content/index.ts";
import { hasPriorityMark, type PriorityPick } from "@/lib/notes/priority.ts";
import { Chip } from "./chip.tsx";

export type PriorityChipProps = {
  priority?: PriorityPick;
  onRemove?: () => void;
  disabled?: boolean;
  accentOnly?: boolean;
};

export function PriorityChip({ priority, onRemove, disabled, accentOnly }: PriorityChipProps) {
  if (!hasPriorityMark(priority)) return null;
  return (
    <Chip
      label={copy.priority[priority]}
      variant={accentOnly || priority === "high" ? "accent" : "tag"}
      onRemove={onRemove}
      removeLabel={copy.priority.remove}
      disabled={disabled}
    />
  );
}
