import bar from "@/components/add-panel/add-toolbar.module.css";
import styles from "./voice-audio.module.css";
import { PauseIcon, RecordIcon } from "@phosphor-icons/react";
import { Icon } from "@/components/icon/icon.tsx";
import { VOICE_WORDS } from "./voice-audio-data.ts";

export function RecordTools({ paused, onPause }: { paused: boolean; onPause: () => void }) {
  return (
    <div className={bar.addToolbar}>
      <div className={styles.recordTools} role="toolbar" aria-label={VOICE_WORDS.recording}>
        <button type="button" className={styles.pauseButton} onClick={onPause}>
          <Icon icon={paused ? RecordIcon : PauseIcon} />
          {paused ? VOICE_WORDS.resume : VOICE_WORDS.pause}
        </button>
      </div>
    </div>
  );
}
