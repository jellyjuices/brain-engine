import bar from "@/components/add-panel/add-toolbar.module.css";
import styles from "./voice-recorder.module.css";
import { PauseIcon, PlayIcon, RecordIcon } from "@/components/icons/phosphor/index.ts";
import { Icon } from "@/components/icon/icon.tsx";
import { copy } from "@/content/index.ts";

export function RecordTools({
  paused,
  onPause,
  canPlay = false,
  playing = false,
  onPlay,
}: {
  paused: boolean;
  onPause: () => void;
  canPlay?: boolean;
  playing?: boolean;
  onPlay?: () => void;
}) {
  return (
    <div className={bar.addToolbar}>
      <div className={styles.recordTools} role="toolbar" aria-label={copy.voice.recording}>
        {paused && canPlay && (
          <button type="button" className={styles.pauseButton} onClick={onPlay}>
            <Icon icon={playing ? PauseIcon : PlayIcon} />
            {playing ? copy.voice.pausePlay : copy.voice.play}
          </button>
        )}
        <button type="button" className={styles.pauseButton} onClick={onPause} autoFocus>
          <Icon icon={paused ? RecordIcon : PauseIcon} />
          {paused ? copy.voice.resume : copy.voice.pause}
        </button>
      </div>
    </div>
  );
}
