import type { ReactNode } from "react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { copy } from "@/content/index.ts";
import { onHomeServer } from "@/lib/platform/this-device.ts";
import type { AgentView } from "@/lib/sync/agent-api.ts";
import type { SettingsState } from "./use-settings.ts";

export interface AgentGateProps {
  settings: SettingsState;
  children: (agent: AgentView) => ReactNode;
}

export function AgentGate({ settings, children }: AgentGateProps) {
  const { away, checkAgain, agent } = settings;
  const { loaded, retry } = agent;
  if (!onHomeServer())
    return <EmptyState title={copy.setup.onlyHere} body={copy.setup.onlyHereBody} />;
  if (away || loaded.kind === "offline")
    return (
      <EmptyState
        kind="offline"
        title={copy.common.noServer}
        body={copy.setup.noServerBody}
        onRetry={away ? checkAgain : retry}
      />
    );
  if (loaded.kind === "ready") return children(loaded.data);
  const what = copy.setup.agent.theAgent;
  if (loaded.kind === "loading") return <EmptyState kind="loading" what={what} />;
  return <EmptyState kind="error" what={what} onRetry={retry} />;
}
