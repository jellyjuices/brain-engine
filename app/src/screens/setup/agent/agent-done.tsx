import {
  ChatCircleDotsIcon,
  CloudIcon,
  GlobeSimpleIcon,
  KeyIcon,
  ShieldCheckIcon,
} from "@/components/icons/phosphor/index.ts";
import { copy } from "@/content/index.ts";
import type { LinkedAgent } from "@/lib/sync/agent-api.ts";
import { SetupMoment } from "../setup-moment.tsx";
import { SetupPoints, type SetupPoint } from "../setup-points.tsx";

const words = copy.setup.agent;

const FACTS: Record<LinkedAgent["kind"], SetupPoint[]> = {
  local: [{ icon: ShieldCheckIcon, title: words.stays }],
  claude: [
    { icon: CloudIcon, title: words.toAnthropic, sub: words.notPrivate },
    { icon: ChatCircleDotsIcon, title: words.chatOnly },
  ],
  other: [
    { icon: GlobeSimpleIcon, title: words.waitsOnline },
    { icon: KeyIcon, title: words.waitsToken },
  ],
};

export interface AgentDoneProps {
  agent: LinkedAgent;
  nextLabel?: string;
  onNext: () => void;
}

export function AgentDone({ agent, nextLabel = copy.common.done, onNext }: AgentDoneProps) {
  const waits = agent.kind === "other";
  return (
    <SetupMoment
      title={waits ? words.waits : words.linked(agent.name)}
      text={waits ? words.waitsText : undefined}
      later={words.change}
      nextLabel={nextLabel}
      onNext={onNext}
    >
      <SetupPoints label={words.facts} points={FACTS[agent.kind]} />
    </SetupMoment>
  );
}
