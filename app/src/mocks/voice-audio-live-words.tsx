import styles from "./voice-audio.module.css";
import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { SPOKEN } from "./voice-audio-data.ts";

const WORDS = SPOKEN.text.split(/\s+/);
const EVERY_MS = 380;
const OLD_MS = 3000;
const GONE_MS = 3600;

type Word = { id: number; text: string; at: number };

function useLiveWords(hearing: boolean) {
  const [words, setWords] = useState<Word[]>([]);
  const [now, setNow] = useState(0);
  const next = useRef(0);
  const last = useRef(0);
  useEffect(() => {
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      setWords((list) => {
        const kept = list.filter((w) => time - w.at < GONE_MS);
        if (!hearing || time - last.current < EVERY_MS) return kept;
        last.current = time;
        const id = next.current++;
        return [...kept, { id, text: WORDS[id % WORDS.length]!, at: time }];
      });
    }, 100);
    return () => clearInterval(timer);
  }, [hearing]);
  return { words, now };
}

export function LiveWords({ hearing }: { hearing: boolean }) {
  const { words, now } = useLiveWords(hearing);
  return (
    <p className={styles.liveWords} aria-live="off">
      {words.map((w) => (
        <span key={w.id} className={clsx(styles.liveWord, now - w.at > OLD_MS && styles.isOld)}>
          {w.text}
        </span>
      ))}
    </p>
  );
}
