import { useEffect, useState, type ReactNode } from "react";
import styles from "@/components/pair-code/pair-code.module.css";
import { PairQr } from "@/components/pair-code/pair-qr.tsx";
import visually from "@/components/visually-hidden/visually-hidden.module.css";
import { CODES, CODE_SECONDS, PAIR_WORDS } from "./pairing-data.ts";
import { PairingTime } from "./pairing-time.tsx";

export interface PairingCodeProps {
  host: string;
  startAt?: number;
  children?: (code: string) => ReactNode;
}

interface ShownCode {
  made: number;
  left: number;
}

function oneSecondLater({ made, left }: ShownCode): ShownCode {
  return left > 1 ? { made, left: left - 1 } : { made: made + 1, left: CODE_SECONDS };
}

export function PairingCode({ host, startAt = CODE_SECONDS, children }: PairingCodeProps) {
  const [{ made, left }, setShown] = useState<ShownCode>({ made: 0, left: startAt });
  const code = CODES[made % CODES.length]!;

  useEffect(() => {
    const timer = setInterval(() => setShown(oneSecondLater), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className={styles.code}>
      <p className={styles.words}>{PAIR_WORDS.scan}</p>
      <PairQr app={`https://${host}`} code={code.replace(" ", "")} />
      <p className={styles.words}>{PAIR_WORDS.typeAt(host)}</p>
      <p className={styles.letters}>{code}</p>
      <PairingTime key={made} left={left} />
      <p role="status" className={visually.hidden}>
        {made > 0 && PAIR_WORDS.changed(code)}
      </p>
      {children?.(code)}
    </div>
  );
}
