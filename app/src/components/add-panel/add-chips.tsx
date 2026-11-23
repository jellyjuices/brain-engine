import styles from "./add-chips.module.css";
import type { Suggestion } from "@/lib/notes/mention.ts";
import { DateChip } from "./date-chip.tsx";
import { DestinationChips } from "./destination-chips.tsx";
import { copy } from "@/content/index.ts";

export function AddChips({
  date,
  onClearDate,
  homes,
  picked,
  onPick,
}: {
  date: string | null;
  onClearDate: () => void;
  homes: Suggestion[];
  picked: string | null;
  onPick: (s: Suggestion | null) => void;
}) {
  if (!date && homes.length === 0) return null;
  return (
    <div className={styles.addChips} role="group" aria-label={copy.add.details}>
      {date && <DateChip date={date} onRemove={onClearDate} />}
      {homes.length > 0 && <DestinationChips suggestions={homes} picked={picked} onPick={onPick} />}
    </div>
  );
}
