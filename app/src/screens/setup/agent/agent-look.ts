import type { HomeMoment } from "@/components/illustration/home-scene.tsx";
import type { LinkedAgent } from "@/lib/sync/agent-api.ts";
import type { SearchStatus } from "./use-model-search.ts";

export type AgentBeat = "intro" | "pick" | "apps" | "claude" | "setUp" | "done";

const MOMENTS: Partial<Record<AgentBeat, HomeMoment>> = {
  intro: "meetHelper",
  claude: "waitingHelper",
  setUp: "newHelper",
};

const LINKED: Record<LinkedAgent["kind"], HomeMoment> = {
  local: "homeHelper",
  claude: "farHelper",
  other: "waitingHelper",
};

export function agentMoment(
  beat: AgentBeat,
  status: SearchStatus,
  agent: LinkedAgent | null,
): HomeMoment {
  if (beat === "done" && agent) return LINKED[agent.kind];
  if (beat === "pick" && status === "stopped") return "asleepHelper";
  return MOMENTS[beat] ?? "chooseHelper";
}
