import { SparkleIcon } from "@/components/icons/phosphor/index.ts";
import { useId } from "react";
import { ListRow } from "@/components/list/list-row.tsx";
import { Switch } from "@/components/switch/switch.tsx";
import { copy } from "@/content/index.ts";
import { onHomeServer } from "@/lib/platform/this-device.ts";
import type { PrivacyView } from "@/lib/sync/privacy-api.ts";
import { pagePath } from "./page-ids.ts";
import { aiLine } from "./settings-text.ts";
import { turnOffAiSheet } from "./turn-off-ai-sheet.tsx";

export function AiRow({ view, onSet }: { view: PrivacyView; onSet: (ai: boolean) => void }) {
  const label = useId();
  const { ai, agent } = view;
  const row = { icon: SparkleIcon, sub: aiLine(view) };

  async function toggle() {
    if (ai && !(await turnOffAiSheet())) return;
    onSet(!ai);
  }

  if (!agent) {
    const opens = onHomeServer();
    return (
      <ListRow
        {...row}
        title={copy.privacy.ai.title}
        chevron={opens}
        href={opens ? pagePath("server/agent") : undefined}
      />
    );
  }
  return (
    <ListRow
      {...row}
      title={<span id={label}>{copy.privacy.ai.title}</span>}
      end={<Switch on={ai} labelledBy={label} onToggle={() => void toggle()} />}
    />
  );
}
