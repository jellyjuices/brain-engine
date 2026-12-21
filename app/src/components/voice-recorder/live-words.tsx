import styles from "./voice-recorder.module.css";

export function LiveWords({ words }: { words: { id: number; text: string }[] }) {
  return (
    <p className={styles.liveWords} aria-live="off">
      {words.map((word) => (
        <span key={word.id} className={styles.liveWord}>
          {word.text}
        </span>
      ))}
    </p>
  );
}
