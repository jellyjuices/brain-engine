import { useEffect, useState } from "react";
import { PairingTitle } from "./pairing-title.tsx";
import { LINK_WORDS } from "./pairing-words.ts";
import page from "./pairing-page.module.css";
import styles from "./pairing-code-step.module.css";

const WAIT_SECONDS = 15 * 60;

export function PairingWait({ onOver }: { onOver: () => void }) {
  const [left, setLeft] = useState(WAIT_SECONDS);

  useEffect(() => {
    const tick = setTimeout(() => (left > 1 ? setLeft(left - 1) : onOver()), 1000);
    return () => clearTimeout(tick);
  }, [left, onOver]);

  return (
    <div className={page.step}>
      <PairingTitle>{LINK_WORDS.waitTitle}</PairingTitle>
      <p role="timer" className={styles.clock}>
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
      </p>
      <p className={page.text}>{LINK_WORDS.waitBody}</p>
    </div>
  );
}
