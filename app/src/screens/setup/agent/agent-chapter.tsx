import {
  BookOpenTextIcon,
  ChatCircleDotsIcon,
  CheckCircleIcon,
} from "@/components/icons/phosphor/index.ts";
import { useState, type ReactNode } from "react";
import { copy } from "@/content/index.ts";
import type { LinkedAgent } from "@/lib/sync/agent-api.ts";
import { SetupMoment } from "../setup-moment.tsx";
import { SetupPage } from "../setup-page.tsx";
import { SetupPoints, type SetupPoint } from "../setup-points.tsx";
import { AgentDone } from "./agent-done.tsx";
import { agentMoment, type AgentBeat } from "./agent-look.ts";
import { AgentSteps } from "./agent-steps.tsx";
import { useClaudeDoor } from "./use-claude-door.ts";
import { useModelSearch } from "./use-model-search.ts";

const words = copy.setup.agent;

const WHAT_IT_DOES: SetupPoint[] = [
  { icon: ChatCircleDotsIcon, title: words.introAsks },
  { icon: BookOpenTextIcon, title: words.introReads },
  { icon: CheckCircleIcon, title: words.introApprove },
];

export interface AgentChapterProps {
  agent: LinkedAgent | null;
  start: AgentBeat;
  rail?: ReactNode;
  nextLabel?: string;
  onLinked?: (agent: LinkedAgent) => void;
  onClose: () => void;
}

export function AgentChapter(props: AgentChapterProps) {
  const { agent: before, start, rail, nextLabel, onLinked, onClose } = props;
  const [agent, setAgent] = useState(before);
  const [beat, setBeat] = useState(start);
  const search = useModelSearch(before?.name, link);
  const claude = useClaudeDoor(start === "claude");
  const { status } = search;
  const isSetUp = beat === "setUp" && (status === "none" || status === "looking");
  const shown = beat === "setUp" && !isSetUp ? "pick" : beat;

  function link(next: LinkedAgent) {
    setAgent(next);
    setBeat("done");
    onLinked?.(next);
  }

  function step() {
    if (shown === "intro")
      return (
        <SetupMoment
          title={words.intro}
          text={words.introText}
          later={words.introLater}
          onSkip={onClose}
          onNext={() => setBeat("pick")}
        >
          <SetupPoints label={words.introPoints} points={WHAT_IT_DOES} />
        </SetupMoment>
      );
    if (shown === "done" && agent)
      return <AgentDone agent={agent} nextLabel={nextLabel} onNext={onClose} />;
    return (
      <AgentSteps
        beat={shown}
        search={search}
        claude={claude}
        agent={agent}
        onBeat={setBeat}
        onLinked={link}
        onSkip={before ? undefined : onClose}
        onClose={start === "intro" ? () => setBeat("intro") : onClose}
      />
    );
  }

  return (
    <SetupPage
      look={{ moment: agentMoment(shown, status, agent) }}
      rail={rail}
      step={shown === "pick" ? `${shown} ${status === "stopped"}` : shown}
      working={shown !== "intro" && shown !== "done"}
    >
      {step()}
    </SetupPage>
  );
}
