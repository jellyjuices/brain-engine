import { useState, type FormEvent } from "react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { LockScreen } from "@/screens/lock/lock.tsx";
import { PAIR_WORDS, WAITING_ADDS, type PairScene } from "./pairing-data.ts";
import { PairingForm } from "./pairing-form.tsx";
import { PairingGuide } from "./pairing-guide.tsx";
import styles from "./pairing-mock.module.css";

type Step = "guide" | "pair" | "unlock" | "open";

export function PairingFlow({ scene }: { scene: PairScene }) {
  const first: Step = scene === "safari" ? "guide" : "pair";
  const [step, setStep] = useState<Step>(first);

  function onPaired(name: string) {
    toast(PAIR_WORDS.paired(name), {
      detail: scene === "waiting" ? PAIR_WORDS.cleared(WAITING_ADDS) : undefined,
    });
    setStep("unlock");
  }

  function onUnlock(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    setStep("open");
  }

  if (step === "unlock")
    return (
      <div onSubmitCapture={onUnlock}>
        <LockScreen />
      </div>
    );
  if (step === "open")
    return (
      <EmptyState
        title={PAIR_WORDS.openTitle}
        body={PAIR_WORDS.openBody}
        action={
          <Button variant="outlined" onClick={() => setStep(first)}>
            {PAIR_WORDS.again}
          </Button>
        }
      />
    );
  return (
    <div className={styles.pairPage}>
      {step === "guide" ? (
        <PairingGuide onStay={() => setStep("pair")} />
      ) : (
        <PairingForm scene={scene === "safari" ? "qr" : scene} onPaired={onPaired} />
      )}
    </div>
  );
}
