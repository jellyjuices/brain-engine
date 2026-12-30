import {
  ChatCircleDotsIcon,
  PlusIcon,
  SparkleIcon,
  TrayIcon,
} from "@/components/icons/phosphor/index.ts";
import { copy } from "@/content/index.ts";
import type { LinkedAgent } from "@/lib/sync/agent-api.ts";
import { SetupMoment } from "../setup-moment.tsx";
import { SetupPoints, type SetupPoint } from "../setup-points.tsx";

const words = copy.setup;

const LATER: SetupPoint = { icon: SparkleIcon, title: words.readLater, sub: words.readLaterHint };
const AGAIN: SetupPoint = { icon: PlusIcon, title: words.again, sub: words.againHint };
const IN_CLAUDE: SetupPoint = {
  icon: ChatCircleDotsIcon,
  title: words.again,
  sub: words.againClaudeHint,
};

function pointsFor(agent: LinkedAgent | null): SetupPoint[] {
  if (agent?.kind === "claude") return [IN_CLAUDE];
  if (agent?.kind !== "local") return [LATER, AGAIN];
  return [{ icon: TrayIcon, title: words.inbox, sub: words.inboxHint(agent.name) }, AGAIN];
}

export interface IntakeDoneProps {
  name: string;
  agent: LinkedAgent | null;
  onNext: () => void;
}

export function IntakeDone({ name, agent, onNext }: IntakeDoneProps) {
  return (
    <SetupMoment title={words.intakeDone} text={words.answersAt(name)} onNext={onNext}>
      <SetupPoints points={pointsFor(agent)} />
    </SetupMoment>
  );
}
