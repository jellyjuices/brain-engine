import { useState } from "react";
import { CheckIcon, DownloadSimpleIcon, KeyIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { ONLINE_WORDS } from "./go-online-data.ts";
import { RUNNER_WORDS as WORDS } from "./intake-runner-data.ts";
import { OnboardingPoints } from "./onboarding-points.tsx";
import { OnboardingStep } from "./onboarding-step.tsx";
import { PairingCopyRow } from "./pairing-copy-row.tsx";
import { BRAIN } from "./pairing-data.ts";
import { useMockWait } from "./use-mock-wait.ts";

const { address, token, tokenHint } = ONLINE_WORDS.door;

function ClaudeFileRow() {
  const [saved, setSaved] = useState(false);
  return (
    <ListRow
      title={WORDS.claudeFile}
      sub={WORDS.claudeFileName}
      end={
        <Button
          type="button"
          variant="outlined"
          size="sm"
          icon={saved ? CheckIcon : DownloadSimpleIcon}
          onClick={() => setSaved(true)}
        >
          {saved ? WORDS.claudeDownloaded : WORDS.claudeDownload}
        </Button>
      }
    />
  );
}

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
        <ClaudeFileRow />
        <PairingCopyRow title={address} value={BRAIN.localDoor} />
        <PairingCopyRow title={token} value={BRAIN.token} />
      </List>
      <OnboardingPoints size="sm" points={[{ icon: KeyIcon, title: tokenHint }]} />
    </OnboardingStep>
  );
}
