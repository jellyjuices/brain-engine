import { useCallback } from "react";
import { List } from "@/components/list/list.tsx";
import { OnboardingStep } from "./onboarding-step.tsx";
import { ONBOARDING_WORDS as WORDS } from "./onboarding-words.ts";
import { PairingCopyRow } from "./pairing-copy-row.tsx";
import { useMockWait } from "./use-mock-wait.ts";

export interface OnboardingChatProps {
  onBack: () => void;
  onSkip: () => void;
  onAnswered: (answers: number) => void;
}

export function OnboardingChat({ onBack, onSkip, onAnswered }: OnboardingChatProps) {
  const answered = useCallback(() => onAnswered(1), [onAnswered]);
  const chat = useMockWait(answered);
  return (
    <OnboardingStep
      question={WORDS.chat}
      hint={WORDS.chatHint}
      onClose={onBack}
      skipLabel={WORDS.skip}
      onSkip={onSkip}
      nextLabel={WORDS.chatNext}
      nextBusy={chat.waiting}
      nextBusyLabel={WORDS.chatBusy}
      onNext={chat.start}
    >
      <List label={WORDS.chat}>
        <PairingCopyRow title={WORDS.chatLabel} value={WORDS.chatLine} />
      </List>
    </OnboardingStep>
  );
}
