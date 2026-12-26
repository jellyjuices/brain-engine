import { useEffect, useState } from "react";
import styles from "./pairing-state.module.css";

const WAIT_SECONDS = 15 * 60;

export function PairingWait({ onOver }: { onOver: () => void }) {
  const [left, setLeft] = useState(WAIT_SECONDS);

  useEffect(() => {
    const tick = setTimeout(() => (left > 1 ? setLeft(left - 1) : onOver()), 1000);
    return () => clearTimeout(tick);
  }, [left, onOver]);

  return (
    <p role="timer" aria-live="off" className={styles.clock}>
      {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
    </p>
  );
}
