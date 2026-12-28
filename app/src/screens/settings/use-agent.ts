import { useState } from "react";
import { useLoaded } from "@/hooks/use-loaded.ts";
import { fetchAgentView, type AgentView, type LinkedAgent } from "@/lib/sync/agent-api.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";

export function useAgent(connection: string) {
  const { loaded: read, retry } = useLoaded(fetchAgentView, connection);
  const [linked, setLinked] = useState<LinkedAgent>();
  const loaded: Loaded<AgentView> =
    read.kind === "ready" && linked ? { kind: "ready", data: { ...read.data, ...linked } } : read;
  return { loaded, retry, onLinked: setLinked };
}
