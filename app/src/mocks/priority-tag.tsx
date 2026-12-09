import { Chip } from "@/components/chip/chip.tsx";
import { WORDS, type Priority } from "./priority-look.ts";

export function PriorityTag({ priority, onRemove }: { priority: Priority; onRemove?: () => void }) {
  if (priority !== "high") return null;
  return (
    <Chip label={WORDS.high} variant="accent" onRemove={onRemove} removeLabel={WORDS.remove} />
  );
}
