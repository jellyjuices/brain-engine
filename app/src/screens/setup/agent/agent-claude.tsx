import { HouseLineIcon, KeyIcon } from "@/components/icons/phosphor/index.ts";
import { AgentTokenList } from "@/components/agent-token/agent-token-list.tsx";
import { NewTokenButton } from "@/components/agent-token/new-token-button.tsx";
import { copy } from "@/content/index.ts";
import type { LinkedAgent } from "@/lib/sync/agent-api.ts";
import { SetupLoadState } from "../setup-load-state.tsx";
import { SetupPoints } from "../setup-points.tsx";
import { SetupProblem } from "../setup-problem.tsx";
import { SetupStep } from "../setup-step.tsx";
import { ClaudeFileRow } from "./claude-file-row.tsx";
import { useClaudeCheck } from "./use-claude-check.ts";
import type { ClaudeDoorState } from "./use-claude-door.ts";

const words = copy.setup.agent;

export interface AgentClaudeProps {
  claude: ClaudeDoorState;
  agent: LinkedAgent | null;
  onBack: () => void;
  onLinked: (agent: LinkedAgent) => void;
}

export function AgentClaude({ claude, agent, onBack, onLinked }: AgentClaudeProps) {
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
          safe={agent ? words.safeLinked : words.safe}
          next={words.claudeSilentNext}
        />
      )}
      {agent?.kind === "local" && (
        <SetupPoints
          size="sm"
          points={[{ icon: HouseLineIcon, title: words.claudeStops(agent.name) }]}
        />
      )}
      <AgentTokenList
        label={words.claudeQuestion}
        file={<ClaudeFileRow />}
        address={`${location.origin}/mcp`}
        token={token}
      />
      {token ? (
        <SetupPoints size="sm" points={[{ icon: KeyIcon, title: words.tokenHint }]} />
      ) : (
        <NewTokenButton disabled={status === "waiting"} onMake={makeNew} />
      )}
    </SetupStep>
  );
}
