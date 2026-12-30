import { CheckIcon, KeyIcon } from "@/components/icons/phosphor/index.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { copy } from "@/content/index.ts";
import { go } from "@/lib/platform/router.ts";
import type { AgentView } from "@/lib/sync/agent-api.ts";
import { OpenRow } from "./open-row.tsx";

const words = copy.setup.agent;
const PICKED = <CheckIcon aria-label={copy.common.current} />;

export interface AgentAppsProps {
  agent: AgentView;
  disabled: boolean;
}

export function AgentApps({ agent, disabled }: AgentAppsProps) {
  const isClaude = agent.kind === "claude";

  async function linkClaude() {
    if (isClaude || disabled) return;
    const answer = await confirmSheet(words.claudeAsk, words.claudeAskBody, [
      { id: "link", label: words.claudeQuestion },
      {
        id: "keep",
        label: agent.kind === "none" ? copy.settings.notNow : words.keep,
        variant: "outlined",
      },
    ]);
    if (answer === "link") go("/setup/agent?app=claude");
  }

  return (
    <List label={words.appPlace}>
      <ListRow
        title={words.claude}
        sub={words.appPrivacy}
        end={isClaude && PICKED}
        onClick={() => void linkClaude()}
      />
      {agent.kind === "other" && <ListRow title={words.other} sub={words.otherHint} end={PICKED} />}
      <OpenRow
        page="server/agent/token"
        icon={KeyIcon}
        title={words.details}
        sub={words.detailsRow}
      />
    </List>
  );
}
