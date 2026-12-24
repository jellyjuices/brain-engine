import { List } from "@/components/list/list.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import { copy } from "@/content/index.ts";
import { RUNNER_WORDS } from "./intake-runner-data.ts";
import { PairingCopyRow } from "./pairing-copy-row.tsx";
import { BRAIN } from "./pairing-data.ts";
import styles from "./pairing-mock.module.css";

export function IntakeRunnerClaude({
  onBack,
  onFinish,
}: {
  onBack: () => void;
  onFinish: () => void;
}) {
  return (
    <WizardStep
      title={RUNNER_WORDS.title}
      step={0}
      count={1}
      stepLabel=""
      question={RUNNER_WORDS.claudeQuestion}
      hint={RUNNER_WORDS.claudeHint}
      backLabel={copy.common.back}
      onClose={onBack}
      nextLabel={RUNNER_WORDS.finish}
      onNext={onFinish}
    >
      <List label={RUNNER_WORDS.claudeQuestion}>
        <PairingCopyRow title={RUNNER_WORDS.address} value={BRAIN.localDoor} />
        <PairingCopyRow title={RUNNER_WORDS.token} value={BRAIN.token} />
      </List>
      <p className={styles.hint}>{RUNNER_WORDS.tokenHint}</p>
      <SectionHeader title={RUNNER_WORDS.start} as="h3" />
      <List>
        <PairingCopyRow title={RUNNER_WORDS.startLabel} value={RUNNER_WORDS.startLine} />
      </List>
    </WizardStep>
  );
}
