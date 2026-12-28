import { useEffect, useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { SampleQr } from "./sample-qr.tsx";
import styles from "./setup-mock.module.css";

export type CodeState = "loading" | "ready" | "ended" | "error";

const CODE_SECONDS = 600;
const CODES = ["K7PQ 4MXN", "T3WD 9HBC", "R6FJ 2VZE"];

function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function PairCode({ address, start = "ready" }: { address: string; start?: CodeState }) {
  const [state, setState] = useState(start);
  const [turn, setTurn] = useState(0);
  const [left, setLeft] = useState(CODE_SECONDS);

  useEffect(() => {
    if (state !== "ready" || left === 0) return;
    const timer = window.setTimeout(() => setLeft(left - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [state, left]);

  function newCode() {
    setTurn(turn + 1);
    setLeft(CODE_SECONDS);
    setState("ready");
  }

  if (state === "loading") return <EmptyState kind="loading" what="a new code" />;
  if (state === "error") return <EmptyState kind="error" what="a new code" onRetry={newCode} />;
  if (state === "ended" || left === 0)
    return (
      <EmptyState
        title="This code ended"
        body="A code works once, for 10 minutes."
        action={
          <Button variant="outlined" onClick={newCode}>
            Get a new code
          </Button>
        }
      />
    );
  return (
    <div className={styles.pairCode}>
      <SampleQr />
      <p className={styles.note}>
        Or open <strong>{address}</strong> on the new device and type
      </p>
      <p className={styles.code}>{CODES[turn % CODES.length]}</p>
      <p className={styles.note}>Works once. Ends in {clock(left)}.</p>
    </div>
  );
}
