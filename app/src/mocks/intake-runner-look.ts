import type { HomeSceneProps } from "@/components/illustration/home-scene.tsx";
import type { SearchStatus } from "./intake-runner-search.ts";

export type AgentBeat = "intro" | "pick" | "agents" | "claude" | "door" | "setUp" | "done";

const AWAY: HomeSceneProps["lamp"] = { state: "off", place: "outside" };
const HOME: HomeSceneProps["lamp"] = { state: "off", place: "inside" };

const LAMPS: Partial<Record<AgentBeat, HomeSceneProps["lamp"]>> = {
  intro: { state: "on", place: "inside" },
  agents: AWAY,
  claude: AWAY,
  door: AWAY,
};

export function agentLook(
  beat: AgentBeat,
  status: SearchStatus,
  lookDone: HomeSceneProps,
): HomeSceneProps {
  if (beat === "done") return lookDone;
  const rest: HomeSceneProps = { ...lookDone, mood: "hope" };
  const lamp = LAMPS[beat];
  if (lamp) return { ...rest, lamp };
  if (status === "stopped")
    return { ...rest, mood: "sad", lamp: { state: "asleep", place: "inside" } };
  return { ...rest, lamp: status === "none" ? undefined : HOME };
}
