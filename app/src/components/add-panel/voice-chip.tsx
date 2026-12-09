import styles from "./date-chip.module.css";
import { HourglassMediumIcon, RecordIcon } from "@phosphor-icons/react";
import { Chip } from "@/components/chip/chip.tsx";
import { copy } from "@/content/index.ts";

function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function VoiceChip({ recording, seconds }: { recording: boolean; seconds: number }) {
  return (
    <div className={styles.dateChip} role="status">
      <Chip
        variant="accent"
        icon={recording ? RecordIcon : HourglassMediumIcon}
        label={recording ? clock(seconds) : copy.voice.working}
      />
    </div>
  );
}
