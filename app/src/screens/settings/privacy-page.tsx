import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { copy } from "@/content/index.ts";
import { AiRow } from "./ai-row.tsx";
import { AwayPrivacy } from "./away-privacy.tsx";
import { IntakeRow } from "./intake-row.tsx";
import type { SettingsState } from "./use-settings.ts";

export function PrivacyPage({ settings }: { settings: SettingsState }) {
  const { away, checkAgain, privacy } = settings;
  const { loaded, retry, setAi } = privacy;
  const what = copy.privacy.thePage;
  const intake = (
    <List>
      <IntakeRow settings={settings} />
    </List>
  );
  if (away || loaded.kind === "offline")
    return <AwayPrivacy onCheck={checkAgain}>{intake}</AwayPrivacy>;
  if (loaded.kind === "loading") return <EmptyState kind="loading" what={what} />;
  if (loaded.kind !== "ready") return <EmptyState kind="error" what={what} onRetry={retry} />;
  return (
    <>
      <List>
        <AiRow view={loaded.data} onSet={(ai) => void setAi(loaded.data, ai)} />
      </List>
      {intake}
    </>
  );
}
