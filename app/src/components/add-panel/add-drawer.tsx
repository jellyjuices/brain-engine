import styles from "./add-drawer.module.css";
import { Calendar } from "@/components/calendar/calendar.tsx";
import { MentionSuggestions } from "@/components/mention-suggestions/mention-suggestions.tsx";
import { todayIso } from "@/lib/notes/model.ts";
import { DateChip } from "./date-chip.tsx";
import { keepFocus } from "./keep-focus.ts";
import type { useAddText } from "./use-add-text.ts";

type AddDrawerProps = Pick<ReturnType<typeof useAddText>, "mentions" | "when"> & {
  journal: boolean;
};

export function AddDrawer({ mentions, when, journal }: AddDrawerProps) {
  if (mentions.kind && mentions.suggestions.length > 0) {
    return (
      <MentionSuggestions
        kind={mentions.kind}
        suggestions={mentions.suggestions}
        onPick={mentions.pick}
      />
    );
  }
  if (when.calendar) {
    const now = todayIso();
    return (
      <div className={styles.dayPicker} onPointerDown={keepFocus} onMouseDown={keepFocus}>
        <Calendar
          today={now}
          min={journal ? undefined : now}
          value={when.date ?? now}
          onPick={when.set}
        />
      </div>
    );
  }
  if (when.open) {
    return <MentionSuggestions kind="date" suggestions={when.suggestions} onPick={when.pick} />;
  }
  if (journal && when.date) return <DateChip date={when.date} onRemove={when.clear} />;
  return null;
}
