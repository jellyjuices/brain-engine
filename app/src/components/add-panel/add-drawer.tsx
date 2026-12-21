import styles from "./add-drawer.module.css";
import { Calendar } from "@/components/calendar/calendar.tsx";
import { MentionSuggestions } from "@/components/mention-suggestions/mention-suggestions.tsx";
import { todayIso } from "@/lib/notes/model.ts";
import { DateChip } from "./date-chip.tsx";
import { keepFocus } from "./keep-focus.ts";
import type { useAddText } from "./use-add-text.ts";
import type { useVoice } from "./use-voice.ts";
import { RecordedPlayer } from "@/components/audio-player/audio-player.tsx";

type AddDrawerProps = Pick<ReturnType<typeof useAddText>, "mentions" | "when"> & {
  journal: boolean;
  voice?: ReturnType<typeof useVoice>;
};

export function AddDrawer({ mentions, when, journal, voice }: AddDrawerProps) {
  if (voice?.live) return null;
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
  if (voice?.audio)
    return (
      <div className={styles.recorded} onPointerDown={keepFocus} onMouseDown={keepFocus}>
        <RecordedPlayer
          seconds={voice.audioSeconds ?? 0}
          audio={voice.audio}
          onRemove={voice.clearAudio}
        />
      </div>
    );
  if (journal && when.date) return <DateChip date={when.date} onRemove={when.clear} />;
  return null;
}
