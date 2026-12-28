import type { LinkedAgent } from "@/lib/sync/agent-api.ts";
import { AgentApps } from "./agent-apps.tsx";
import { AgentClaude } from "./agent-claude.tsx";
import type { AgentBeat } from "./agent-look.ts";
import { AgentPick } from "./agent-pick.tsx";
import { AgentSetUp } from "./agent-set-up.tsx";
import type { ClaudeDoorState } from "./use-claude-door.ts";
import type { ModelSearch } from "./use-model-search.ts";

export interface AgentStepsProps {
  beat: AgentBeat;
  search: ModelSearch;
  claude: ClaudeDoorState;
  agent: LinkedAgent | null;
  onBeat: (beat: AgentBeat) => void;
  onLinked: (agent: LinkedAgent) => void;
  onSkip?: () => void;
  onClose: () => void;
}

export function AgentSteps(props: AgentStepsProps) {
  const { beat, search, claude, agent, onBeat, onLinked, onSkip, onClose } = props;

  function openClaude() {
    claude.open();
    onBeat("claude");
  }

  switch (beat) {
    case "apps":
      return (
        <AgentApps
          agent={agent}
          onBack={() => onBeat("pick")}
          onSkip={onSkip}
          onClaude={openClaude}
          onLinked={onLinked}
        />
      );
    case "claude":
      return (
        <AgentClaude
          claude={claude}
          agent={agent}
          onBack={() => onBeat("apps")}
          onLinked={onLinked}
        />
      );
    case "setUp":
      return (
        <AgentSetUp
          looking={search.status === "looking"}
          onBack={() => onBeat("pick")}
          onSkip={onSkip}
          onLook={search.look}
        />
      );
    default:
      return (
        <AgentPick
          search={search}
          isLinked={!!agent}
          ways={{ onClose, onSkip }}
          onApps={() => onBeat("apps")}
          onSetUp={() => onBeat("setUp")}
        />
      );
  }
}
