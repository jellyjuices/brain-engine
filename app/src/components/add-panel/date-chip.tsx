import styles from "./date-chip.module.css";
import { CalendarDotsIcon } from "@/components/icons/phosphor/index.ts";
import { Chip } from "@/components/chip/chip.tsx";
import { longDate } from "@/lib/notes/model.ts";
import { keepFocus } from "./keep-focus.ts";

export function DateChip({ date, onRemove }: { date: string; onRemove: () => void }) {
  return (
    <div className={styles.dateChip} onPointerDown={keepFocus} onMouseDown={keepFocus}>
      <Chip label={longDate(date)} variant="accent" icon={CalendarDotsIcon} onRemove={onRemove} />
    </div>
  );
}
