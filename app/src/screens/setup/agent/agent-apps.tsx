import { useState } from "react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { failureText, linkApp, type LinkedAgent } from "@/lib/sync/agent-api.ts";
import { SetupStep } from "../setup-step.tsx";

const words = copy.setup.agent;

export interface AgentAppsProps {
  agent: LinkedAgent | null;
  onBack: () => void;
  onSkip?: () => void;
  onClaude: () => void;
  onLinked: (agent: LinkedAgent) => void;
}

async function mayStop(agent: LinkedAgent | null): Promise<boolean> {
  if (agent?.kind !== "local") return true;
  const answer = await confirmSheet(words.otherAsk, words.otherAskBody(agent.name), [
    { id: "link", label: words.otherAskYes },
    { id: "keep", label: words.keep, variant: "outlined" },
  ]);
  return answer === "link";
}

export function AgentApps({ agent, onBack, onSkip, onClaude, onLinked }: AgentAppsProps) {
  const [saving, setSaving] = useState(false);

  async function pickOther() {
    if (!(await mayStop(agent))) return;
    setSaving(true);
    const res = await linkApp("other");
    setSaving(false);
    if (res.ok) return onLinked(res.data);
    toast(failureText(res), { tone: "error" });
  }

  return (
    <SetupStep question={words.apps} hint={words.appsHint} onClose={onBack} onSkip={onSkip}>
      <List label={words.apps}>
        <ListRow title={words.claude} sub={words.claudeHint} chevron onClick={onClaude} />
        <ListRow
          title={words.other}
          sub={words.otherHint}
          chevron={!saving}
          busy={saving}
          onClick={saving ? undefined : () => void pickOther()}
        />
      </List>
    </SetupStep>
  );
}
