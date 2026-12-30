import { ShieldCheckIcon } from "@/components/icons/phosphor/index.ts";
import { List } from "@/components/list/list.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import type { AgentView, LinkedAgent } from "@/lib/sync/agent-api.ts";
import { AgentApps } from "./agent-apps.tsx";
import { AgentGate } from "./agent-gate.tsx";
import { AgentModels } from "./agent-models.tsx";
import { AgentSilent } from "./agent-silent.tsx";
import { OpenRow } from "./open-row.tsx";
import { useAgentPick } from "./use-agent-pick.ts";
import type { SettingsState } from "./use-settings.ts";

const words = copy.setup.agent;

interface AgentChoicesProps {
  agent: AgentView;
  onLinked: (agent: LinkedAgent) => void;
}

function AgentChoices({ agent, onLinked }: AgentChoicesProps) {
  const choice = useAgentPick(onLinked);
  const { checking, silent, pick } = choice;
  return (
    <>
      {agent.aiOff && (
        <List>
          <OpenRow
            page="privacy"
            icon={ShieldCheckIcon}
            title={words.aiOff}
            sub={words.aiOffHint}
          />
        </List>
      )}
      {silent && (
        <AgentSilent model={silent} isLinked={agent.kind !== "none"} onCheck={() => pick(silent)} />
      )}
      <section>
        <SectionHeader title={words.models} />
        <AgentModels agent={agent} choice={choice} />
      </section>
      <section>
        <SectionHeader title={words.appPlace} />
        <AgentApps agent={agent} disabled={!!checking} />
      </section>
    </>
  );
}

export function AgentPage({ settings }: { settings: SettingsState }) {
  return (
    <AgentGate settings={settings}>
      {(agent) => <AgentChoices agent={agent} onLinked={settings.agent.onLinked} />}
    </AgentGate>
  );
}
