import { useEffect } from "react";
import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import { ONLINE_WORDS } from "./go-online-data.ts";
import type { WizardShared } from "./go-online-run-step.tsx";
import { PairingCode } from "./pairing-code.tsx";

const words = ONLINE_WORDS.link;

export interface GoOnlineLinkStepProps {
  shared: WizardShared;
  host: string;
  onDone: (device: string | null) => void;
}

export function GoOnlineLinkStep({ shared, host, onDone }: GoOnlineLinkStepProps) {
  useEffect(() => {
    const timer = setTimeout(() => onDone(words.device), words.seconds * 1000);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <WizardStep
      {...shared}
      question={words.question}
      nextLabel={ONLINE_WORDS.next}
      nextBusy
      nextBusyLabel={words.busy}
      onNext={() => {}}
      skipLabel={ONLINE_WORDS.skip}
      onSkip={() => onDone(null)}
    >
      <PairingCode host={host} />
    </WizardStep>
  );
}
