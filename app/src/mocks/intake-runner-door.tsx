import { ONLINE_WORDS } from "./go-online-data.ts";
import { GoOnlineDoor } from "./go-online-door.tsx";
import { RUNNER_WORDS } from "./intake-runner-data.ts";
import { OnboardingStep } from "./onboarding-step.tsx";
import { BRAIN } from "./pairing-data.ts";
import { useMockWait } from "./use-mock-wait.ts";

const words = ONLINE_WORDS.door;

export interface IntakeRunnerDoorProps {
  host: string;
  onBack: () => void;
  onLinked: () => void;
}

export function IntakeRunnerDoor({ host, onBack, onLinked }: IntakeRunnerDoorProps) {
  const link = useMockWait(onLinked);
  return (
    <OnboardingStep
      question={words.question(BRAIN.name)}
      hint={words.hint}
      onClose={onBack}
      nextLabel={RUNNER_WORDS.claudeNext}
      nextBusy={link.waiting}
      nextBusyLabel={RUNNER_WORDS.otherBusy}
      onNext={link.start}
    >
      <GoOnlineDoor freeHost={host} ownDomain={false} claudeHasToken={false} />
    </OnboardingStep>
  );
}
