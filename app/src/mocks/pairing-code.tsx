import { useEffect, useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { CODES, CODE_SECONDS, PAIR_WORDS } from "./pairing-data.ts";
import { PairingQr } from "./pairing-qr.tsx";
import styles from "./pairing-mock.module.css";

function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function PairingCode({ host, startEnded = false }: { host: string; startEnded?: boolean }) {
  const [made, setMade] = useState(0);
  const [left, setLeft] = useState(startEnded ? 0 : CODE_SECONDS);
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
      <PairingQr code={code} ended={ended} />
      {!ended && <p className={styles.codeText}>{code}</p>}
      <p className={styles.hint}>{ended ? PAIR_WORDS.ended : PAIR_WORDS.endsIn(clock(left))}</p>
      <Button type="button" variant={ended ? "primary" : "outlined"} size="sm" onClick={makeNew}>
        {PAIR_WORDS.newCode}
      </Button>
      {!ended && <p className={styles.hint}>{PAIR_WORDS.scan(host)}</p>}
    </div>
  );
}
