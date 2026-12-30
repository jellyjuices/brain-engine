import { useState } from "react";
import { CheckIcon, KeyIcon, ShieldCheckIcon } from "@/components/icons/phosphor/index.ts";
import { AgentTokenList } from "@/components/agent-token/agent-token-list.tsx";
import { NewTokenButton } from "@/components/agent-token/new-token-button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { BRAIN } from "./pairing-data.ts";
import { AGENT_WORDS, CLAUDE_AGENT, LOCAL_AGENTS, type Agent } from "./settings-page-data.ts";
import { OpenRow } from "./settings-page-nest.tsx";
import { AI_WORDS } from "./settings-page-privacy-words.ts";
import type { SettingsSample } from "./settings-page-state.ts";

export function AgentPage({ sample }: { sample: SettingsSample }) {
  const { agent, setAgent, privacy } = sample;

  function link(next: Agent) {
    setAgent(next);
    toast(AGENT_WORDS.linked(next.name));
  }

  async function linkClaude() {
    if (agent?.id === CLAUDE_AGENT.id) return;
    const answer = await confirmSheet(AGENT_WORDS.ask, AGENT_WORDS.askBody, [
      { id: "link", label: AGENT_WORDS.askYes },
      {
        id: "keep",
        label: agent ? AGENT_WORDS.keep : copy.settings.notNow,
        variant: "outlined",
      },
    ]);
    if (answer === "link") link(CLAUDE_AGENT);
  }

  function row(choice: Agent, sub: string, onClick: () => void) {
    const picked = agent?.id === choice.id;
    return (
      <ListRow
        key={choice.id}
        title={choice.name}
        sub={sub}
        end={picked && <CheckIcon aria-label={copy.common.current} />}
        onClick={onClick}
      />
    );
  }

  return (
    <>
      {!privacy.aiOn && (
        <List>
          <OpenRow
            page="privacy"
            icon={ShieldCheckIcon}
            title={AI_WORDS.nowOff}
            sub={AI_WORDS.agentOff}
          />
        </List>
      )}
      <section>
        <SectionHeader title={AGENT_WORDS.local} />
        <List label={AGENT_WORDS.local}>
          {LOCAL_AGENTS.map((local) =>
            row(local, AGENT_WORDS.localPrivacy(local.from), () => link(local)),
          )}
        </List>
      </section>
      <section>
        <SectionHeader title={AGENT_WORDS.apps} />
        <List label={AGENT_WORDS.apps}>
          {row(CLAUDE_AGENT, AGENT_WORDS.appPrivacy, () => void linkClaude())}
          <OpenRow
            page="agentToken"
            icon={KeyIcon}
            title={AGENT_WORDS.details}
            sub={AGENT_WORDS.detailsRow}
          />
        </List>
      </section>
    </>
  );
}

export function AgentTokenPage() {
  const [token, setToken] = useState<string>();

  async function make() {
    setToken(BRAIN.token);
    return { ok: true as const, status: 200, data: { token: BRAIN.token } };
  }

  return (
    <>
      <AgentTokenList
        label={AGENT_WORDS.details}
        address={BRAIN.localDoor}
        token={token}
        once={copy.setup.agent.tokenOnce}
      />
      {!token && <NewTokenButton onMake={make} />}
    </>
  );
}
