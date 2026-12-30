import { SparkleIcon } from "@/components/icons/phosphor/index.ts";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { onHomeServer } from "@/lib/platform/this-device.ts";
import type { AgentView } from "@/lib/sync/agent-api.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";
import { OpenRow } from "./open-row.tsx";

const words = copy.setup.agent;

function agentLine({ name, aiOff }: AgentView): string {
  if (!name) return words.notSetUp;
  return aiOff ? `${name} · ${words.aiOff}` : name;
}

export function AgentRow({ loaded }: { loaded: Loaded<AgentView> }) {
  const agent = loaded.kind === "ready" ? loaded.data : undefined;
  const row = { icon: SparkleIcon, title: words.title, sub: agent && agentLine(agent) };
  if (!onHomeServer()) return <ListRow {...row} />;
  if (agent?.kind === "none") return <ListRow {...row} chevron href="/setup/agent" />;
  return <OpenRow page="server/agent" {...row} />;
}
