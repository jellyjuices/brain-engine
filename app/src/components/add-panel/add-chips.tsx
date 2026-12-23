import styles from "./add-chips.module.css";
import { PriorityChip } from "@/components/chip/priority-chip.tsx";
import type { Suggestion } from "@/lib/notes/mention.ts";
import { hasPriorityMark, type PriorityPick } from "@/lib/notes/priority.ts";
import { DateChip } from "./date-chip.tsx";
import { DestinationChips } from "./destination-chips.tsx";
import { keepFocus } from "./keep-focus.ts";
import { copy } from "@/content/index.ts";

export function AddChips({
  date,
  onClearDate,
  priority,
  onClearPriority,
  homes,
  picked,
  onToggle,
}: {
  date: string | null;
  onClearDate: () => void;
  priority: PriorityPick;
  onClearPriority: () => void;
  homes: Suggestion[];
  picked: string[];
  onToggle: (s: Suggestion) => void;
}) {
  const marked = hasPriorityMark(priority);
  if (!date && !marked && homes.length === 0) return null;
  return (
    <div className={styles.addChips} role="group" aria-label={copy.add.details}>
      {date && <DateChip date={date} onRemove={onClearDate} />}
      {marked && (
        <div onPointerDown={keepFocus} onMouseDown={keepFocus}>
          <PriorityChip priority={priority} onRemove={onClearPriority} accentOnly />
        </div>
      )}
      {homes.length > 0 && (
        <DestinationChips suggestions={homes} picked={picked} onToggle={onToggle} />
      )}
    </div>
  );
}
