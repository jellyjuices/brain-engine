import { List } from "@/components/list/list.tsx";
import { RUNNER_WORDS as WORDS } from "./intake-runner-data.ts";
import { OnboardingStep } from "./onboarding-step.tsx";
import { PairingCopyRow } from "./pairing-copy-row.tsx";
import { BRAIN } from "./pairing-data.ts";
import { useMockWait } from "./use-mock-wait.ts";
import styles from "./pairing-mock.module.css";

export function IntakeRunnerClaude({
  onBack,
  onLinked,
}: {
  onBack: () => void;
  onLinked: () => void;
}) {
  const link = useMockWait(onLinked);
  return (
    <OnboardingStep
      question={WORDS.claudeQuestion}
      hint={WORDS.claudeSteps}
      onClose={onBack}
      nextLabel={WORDS.claudeNext}
      nextBusy={link.waiting}
      nextBusyLabel={WORDS.claudeBusy}
      onNext={link.start}
    >
      <List label={WORDS.claudeQuestion}>
        <PairingCopyRow title={WORDS.address} value={BRAIN.localDoor} />
        <PairingCopyRow title={WORDS.token} value={BRAIN.token} />
      </List>
      <p className={styles.hint}>{WORDS.tokenHint}</p>
    </OnboardingStep>
  );
}
