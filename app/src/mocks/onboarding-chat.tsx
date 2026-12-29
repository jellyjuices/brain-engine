import { useCallback } from "react";
import { IntakeChat } from "@/screens/setup/intake/intake-chat.tsx";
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
    <IntakeChat
      status={chat.waiting ? "waiting" : "idle"}
      onBack={onBack}
      onSkip={onSkip}
      onCheck={chat.start}
    />
  );
}
