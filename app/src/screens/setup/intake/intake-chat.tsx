import { CopyRow } from "@/components/copy-row/copy-row.tsx";
import { List } from "@/components/list/list.tsx";
import { copy } from "@/content/index.ts";
import { SetupProblem } from "../setup-problem.tsx";
import { SetupStep } from "../setup-step.tsx";
import type { WaitStatus } from "../use-wait.ts";

const words = copy.setup;

export interface IntakeChatProps {
  status: WaitStatus;
  onBack: () => void;
  onSkip: () => void;
  onCheck: () => void;
}

export function IntakeChat({ status, onBack, onSkip, onCheck }: IntakeChatProps) {
  const silent = status === "silent";
  return (
    <SetupStep
      question={silent ? words.chatSilent : words.chat}
      hint={silent ? undefined : words.chatHint}
      onClose={onBack}
      onSkip={onSkip}
      nextLabel={silent ? words.agent.checkAgain : words.chatNext}
      nextBusy={status === "waiting"}
      nextBusyLabel={words.chatBusy}
      onNext={onCheck}
    >
      {silent && (
        <SetupProblem
          what={words.chatSilentWhat}
          safe={words.chatSilentSafe}
          next={words.chatSilentNext}
        />
      )}
      <List label={words.chat}>
        <CopyRow title={words.chatLabel} value={words.chatLine} />
      </List>
    </SetupStep>
  );
}
