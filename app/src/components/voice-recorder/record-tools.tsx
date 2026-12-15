import bar from "@/components/add-panel/add-toolbar.module.css";
import styles from "./voice-recorder.module.css";
import { PauseIcon, RecordIcon } from "@phosphor-icons/react";
import { Icon } from "@/components/icon/icon.tsx";
import { copy } from "@/content/index.ts";

export function RecordTools({ paused, onPause }: { paused: boolean; onPause: () => void }) {
  return (
    <div className={bar.addToolbar}>
      <div className={styles.recordTools} role="toolbar" aria-label={copy.voice.recording}>
        <button type="button" className={styles.pauseButton} onClick={onPause}>
          <Icon icon={paused ? RecordIcon : PauseIcon} />
          {paused ? copy.voice.resume : copy.voice.pause}
        </button>
      </div>
    </div>
  );
}
