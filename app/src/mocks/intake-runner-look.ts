import type { HomeMoment } from "@/components/illustration/home-scene.tsx";
import type { Runner } from "./intake-runner-data.ts";
import type { SearchStatus } from "./intake-runner-search.ts";

export type AgentBeat = "intro" | "pick" | "agents" | "claude" | "door" | "setUp" | "done";

const MOMENTS: Partial<Record<AgentBeat, HomeMoment>> = {
  intro: "meetHelper",
  claude: "waitingHelper",
  door: "waitingHelper",
  setUp: "newHelper",
};

function linkedMoment(agent: Runner | null, waits: boolean): HomeMoment {
  if (agent?.kind === "local") return "homeHelper";
  return waits ? "waitingHelper" : "farHelper";
}

export interface AgentPlace {
  beat: AgentBeat;
  status: SearchStatus;
  agent: Runner | null;
  waits: boolean;
}

export function agentMoment({ beat, status, agent, waits }: AgentPlace): HomeMoment {
  if (beat === "done") return linkedMoment(agent, waits);
  if (beat === "pick" && status === "stopped") return "asleepHelper";
  return MOMENTS[beat] ?? "chooseHelper";
}
