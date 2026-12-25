import { useEffect, useState, type ReactNode } from "react";
import clsx from "clsx";
import { Button } from "@/components/button/button.tsx";
import { CODES, CODE_SECONDS, PAIR_WORDS } from "./pairing-data.ts";
import { PairingQr } from "./pairing-qr.tsx";
import { PairingTime } from "./pairing-time.tsx";
import styles from "./pairing-code.module.css";

export interface PairingCodeProps {
  host: string;
  startAt?: number;
  children?: ReactNode;
}

export function PairingCode({ host, startAt = CODE_SECONDS, children }: PairingCodeProps) {
  const [made, setMade] = useState(0);
  const [left, setLeft] = useState(startAt);
  const ended = left === 0;
  const code = CODES[made % CODES.length]!;

  useEffect(() => {
    if (ended) return;
    const timer = setInterval(() => setLeft((now) => Math.max(0, now - 1)), 1000);
    return () => clearInterval(timer);
  }, [ended]);

  function makeNew() {
    setMade(made + 1);
    setLeft(CODE_SECONDS);
  }

  return (
    <div className={styles.code}>
      <p className={styles.words}>{ended ? PAIR_WORDS.endedWhy : PAIR_WORDS.scan}</p>
      <div className={styles.place}>
        <PairingQr code={code} ended={ended} />
        <p role="status" className={clsx(ended && styles.endedText)}>
          {ended && PAIR_WORDS.ended}
        </p>
      </div>
      <p className={styles.words}>{ended ? PAIR_WORDS.endedSafe : PAIR_WORDS.typeAt(host)}</p>
      <p className={clsx(styles.letters, ended && styles.isStopped)}>
        {ended ? <s>{code}</s> : code}
      </p>
      <PairingTime left={left} />
      <div className={styles.renew}>
        <Button type="button" variant={ended ? "primary" : "outlined"} onClick={makeNew}>
          {ended ? PAIR_WORDS.afterEnd : PAIR_WORDS.newCode}
        </Button>
        {!ended && <p className={styles.words}>{PAIR_WORDS.oldStops}</p>}
      </div>
      {!ended && children}
    </div>
  );
}
