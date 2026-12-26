import { KeyIcon } from "@phosphor-icons/react";
import { List } from "@/components/list/list.tsx";
import { ONLINE_WORDS } from "./go-online-data.ts";
import { RUNNER_WORDS as WORDS } from "./intake-runner-data.ts";
import { OnboardingPoints } from "./onboarding-points.tsx";
import { OnboardingStep } from "./onboarding-step.tsx";
import { PairingCopyRow } from "./pairing-copy-row.tsx";
import { BRAIN } from "./pairing-data.ts";
import { useMockWait } from "./use-mock-wait.ts";

const { address, token, tokenHint } = ONLINE_WORDS.door;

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
        <PairingCopyRow title={address} value={BRAIN.localDoor} />
        <PairingCopyRow title={token} value={BRAIN.token} />
      </List>
      <OnboardingPoints size="sm" points={[{ icon: KeyIcon, title: tokenHint }]} />
    </OnboardingStep>
  );
}
