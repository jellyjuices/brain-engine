import { IntakeChat } from "./intake-chat.tsx";
import { useAnswerCheck } from "./use-answer-check.ts";

export interface IntakeClaudeProps {
  before: number;
  onBack: () => void;
  onSkip: () => void;
  onAnswered: (answers: number) => void;
}

export function IntakeClaude({ before, onBack, onSkip, onAnswered }: IntakeClaudeProps) {
  const { status, check } = useAnswerCheck(before, onAnswered);
  return <IntakeChat status={status} onBack={onBack} onSkip={onSkip} onCheck={check} />;
}
