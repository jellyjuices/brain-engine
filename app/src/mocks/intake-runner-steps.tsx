import { useCallback } from "react";
import { IntakeRunnerAgents } from "./intake-runner-agents.tsx";
import { IntakeRunnerClaude } from "./intake-runner-claude.tsx";
import { CLAUDE, OTHER, type Runner } from "./intake-runner-data.ts";
import { IntakeRunnerDoor } from "./intake-runner-door.tsx";
import type { AgentBeat } from "./intake-runner-look.ts";
import { IntakeRunnerPick } from "./intake-runner-pick.tsx";
import type { ModelSearch } from "./intake-runner-search.ts";
import { IntakeRunnerSetUp } from "./intake-runner-set-up.tsx";

export interface IntakeRunnerStepsProps {
  beat: AgentBeat;
  search: ModelSearch;
  host?: string | null;
  onBeat: (beat: AgentBeat) => void;
  onLinked: (agent: Runner) => void;
  onSkip?: () => void;
  onClose?: () => void;
}

export function IntakeRunnerSteps(props: IntakeRunnerStepsProps) {
  const { beat, search, host, onBeat, onLinked, onSkip, onClose } = props;
  const linkClaude = useCallback(() => onLinked(CLAUDE), [onLinked]);
  const linkOther = useCallback(() => onLinked(OTHER), [onLinked]);
  const looksForModel = search.status === "none" || search.status === "looking";

  if (beat === "agents")
    return (
      <IntakeRunnerAgents
        online={!!host}
        onBack={() => onBeat("pick")}
        onSkip={onSkip}
        onClaude={() => onBeat("claude")}
        onOther={host ? () => onBeat("door") : linkOther}
      />
    );
  if (beat === "claude")
    return <IntakeRunnerClaude onBack={() => onBeat("agents")} onLinked={linkClaude} />;
  if (beat === "door" && host)
    return <IntakeRunnerDoor host={host} onBack={() => onBeat("agents")} onLinked={linkOther} />;
  if (beat === "setUp" && looksForModel)
    return (
      <IntakeRunnerSetUp
        looking={search.status === "looking"}
        onBack={() => onBeat("pick")}
        onSkip={onSkip}
        onLook={search.look}
      />
    );
  return (
    <IntakeRunnerPick
      search={search}
      ways={{ onClose, onSkip }}
      onApps={() => onBeat("agents")}
      onSetUp={() => onBeat("setUp")}
    />
  );
}
