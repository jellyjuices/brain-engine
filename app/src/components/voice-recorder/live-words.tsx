import type { CSSProperties } from "react";
import { LIVE_MS, type LiveWord } from "@/components/add-panel/use-live-words.ts";
import styles from "./voice-recorder.module.css";

export function LiveWords({ words }: { words: LiveWord[] }) {
  return (
    <p
      className={styles.liveWords}
      style={{ "--live-for": `${LIVE_MS}ms` } as CSSProperties}
      aria-live="off"
    >
      {words.map((word) => (
        <span key={word.id} className={styles.liveWord}>
          {word.text}
        </span>
      ))}
    </p>
  );
}
