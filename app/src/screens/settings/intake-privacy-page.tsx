import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { copy } from "@/content/index.ts";
import { IntakePartRow } from "./intake-part-row.tsx";
import type { SettingsState } from "./use-settings.ts";

export function IntakePrivacyPage({ settings }: { settings: SettingsState }) {
  const { away, checkAgain, privacy } = settings;
  const { loaded, retry, setLevel } = privacy.intake;
  const words = copy.privacy.intake;
  if (away || loaded.kind === "offline")
    return (
      <EmptyState
        kind="offline"
        title={copy.settings.awayTitle}
        body={copy.settings.needsServer}
        onRetry={checkAgain}
      />
    );
  if (loaded.kind === "loading") return <EmptyState kind="loading" what={words.thePage} />;
  if (loaded.kind !== "ready")
    return <EmptyState kind="error" what={words.thePage} onRetry={retry} />;
  return (
    <List label={words.title}>
      {loaded.data.map(({ part, level }) => (
        <IntakePartRow
          key={part}
          {...words.parts[part]}
          level={level}
          onPick={(next) => void setLevel(loaded.data, { part, level: next })}
        />
      ))}
    </List>
  );
}
