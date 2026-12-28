import { SparkleIcon } from "@phosphor-icons/react";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { useLoaded } from "@/hooks/use-loaded.ts";
import { onHomeServer } from "@/lib/platform/this-device.ts";
import { fetchAgent } from "@/lib/sync/agent-api.ts";

export function AgentRow() {
  const { loaded } = useLoaded(fetchAgent, "agent");
  const opens = onHomeServer();
  return (
    <ListRow
      icon={SparkleIcon}
      title={copy.setup.agent.title}
      sub={loaded.kind === "ready" ? (loaded.data.name ?? copy.setup.agent.notSetUp) : undefined}
      chevron={opens}
      href={opens ? "/setup/agent" : undefined}
    />
  );
}
