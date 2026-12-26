import { useState } from "react";
import { CheckIcon, KeyIcon, ShieldCheckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { PairingCopyRow } from "./pairing-copy-row.tsx";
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
  const [made, setMade] = useState(false);

  async function make() {
    const answer = await confirmSheet(AGENT_WORDS.tokenAsk, AGENT_WORDS.tokenAskBody, [
      { id: "make", label: AGENT_WORDS.newToken },
      { id: "keep", label: copy.settings.notNow, variant: "outlined" },
    ]);
    if (answer === "make") setMade(true);
  }

  return (
    <>
      <List>
        <PairingCopyRow title={AGENT_WORDS.address} value={BRAIN.localDoor} />
        {made ? (
          <PairingCopyRow title={AGENT_WORDS.token} value={BRAIN.token} />
        ) : (
          <ListRow title={AGENT_WORDS.token} sub={AGENT_WORDS.tokenKept} />
        )}
        {made && <ListRow title={AGENT_WORDS.tokenOnce} />}
      </List>
      {!made && (
        <Button variant="outlined" block onClick={() => void make()}>
          {AGENT_WORDS.newToken}
        </Button>
      )}
    </>
  );
}
