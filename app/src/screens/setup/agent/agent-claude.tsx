import { KeyIcon } from "@phosphor-icons/react";
import { CopyRow } from "@/components/copy-row/copy-row.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import type { LinkedAgent } from "@/lib/sync/agent-api.ts";
import { SetupLoadState } from "../setup-load-state.tsx";
import { SetupPoints } from "../setup-points.tsx";
import { SetupProblem } from "../setup-problem.tsx";
import { SetupStep } from "../setup-step.tsx";
import { ClaudeFileRow } from "./claude-file-row.tsx";
import { NewTokenButton } from "./new-token-button.tsx";
import { useClaudeCheck } from "./use-claude-check.ts";
import type { ClaudeDoorState } from "./use-claude-door.ts";

const words = copy.setup.agent;

export interface AgentClaudeProps {
  claude: ClaudeDoorState;
  isLinked: boolean;
  onBack: () => void;
  onLinked: (agent: LinkedAgent) => void;
}

export function AgentClaude({ claude, isLinked, onBack, onLinked }: AgentClaudeProps) {
  const { door, open, makeNew } = claude;
  const { status, start } = useClaudeCheck(onLinked);
  const silent = status === "silent";

  if (door.kind !== "ready")
    return (
      <SetupStep question={words.claudeQuestion} onClose={onBack}>
        <SetupLoadState kind={door.kind} what={words.claudeLines} onRetry={open} />
      </SetupStep>
    );

  const { token, lastCall } = door.data;
  return (
    <SetupStep
      question={silent ? words.claudeSilent : words.claudeQuestion}
      hint={silent ? undefined : words.claudeSteps}
      onClose={onBack}
      nextLabel={silent ? words.checkAgain : words.claudeNext}
      nextBusy={status === "waiting"}
      nextBusyLabel={words.claudeBusy}
      onNext={() => start(lastCall)}
    >
      {silent && (
        <SetupProblem
          what={words.claudeSilentWhat}
          safe={isLinked ? words.safeLinked : words.safe}
          next={words.claudeSilentNext}
        />
      )}
      <List label={words.claudeQuestion}>
        <ClaudeFileRow />
        <CopyRow title={words.address} value={`${location.origin}/mcp`} />
        {token ? (
          <CopyRow title={words.token} value={token} />
        ) : (
          <ListRow title={words.token} sub={words.tokenKept} />
        )}
      </List>
      {token ? (
        <SetupPoints size="sm" points={[{ icon: KeyIcon, title: words.tokenHint }]} />
      ) : (
        <NewTokenButton disabled={status === "waiting"} onMake={makeNew} />
      )}
    </SetupStep>
  );
}
