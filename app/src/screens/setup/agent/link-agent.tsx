import { useState } from "react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { useLoaded } from "@/hooks/use-loaded.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { backUp } from "@/lib/platform/router.ts";
import { onHomeServer } from "@/lib/platform/this-device.ts";
import { fetchAgent, type AgentRead } from "@/lib/sync/agent-api.ts";
import { SetupLoadState } from "../setup-load-state.tsx";
import { AgentChapter } from "./agent-chapter.tsx";

const PARENT = "/settings/server";

function close() {
  backUp(PARENT);
}

function LinkAgentHere() {
  const { loaded, retry } = useLoaded(fetchAgent, "agent");
  const [first, setFirst] = useState<AgentRead>();
  const opensClaude = useRoute().params.get("app") === "claude";
  if (!first && loaded.kind === "ready") setFirst(loaded.data);
  if (first) {
    const agent = first.kind === "none" ? null : first;
    const start = agent ? "pick" : "intro";
    return <AgentChapter agent={agent} start={opensClaude ? "claude" : start} onClose={close} />;
  }
  const kind = loaded.kind === "ready" ? "loading" : loaded.kind;
  return (
    <>
      <PageHeader title={copy.setup.agent.title} onBack={close} />
      <SetupLoadState kind={kind} what={copy.setup.agent.theAgent} onRetry={retry} />
    </>
  );
}

export function LinkAgent() {
  if (onHomeServer()) return <LinkAgentHere />;
  return (
    <>
      <PageHeader title={copy.setup.agent.title} onBack={close} />
      <EmptyState title={copy.setup.onlyHere} body={copy.setup.onlyHereBody} />
    </>
  );
}
