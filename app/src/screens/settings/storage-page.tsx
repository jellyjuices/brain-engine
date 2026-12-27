import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { copy } from "@/content/index.ts";
import { StorageSizes } from "./storage-sizes.tsx";
import type { SettingsState } from "./use-settings.ts";

export function StoragePage({ settings }: { settings: SettingsState }) {
  const { away, checkAgain, storage } = settings;
  const { loaded, retry } = storage;
  if (away)
    return (
      <EmptyState
        kind="offline"
        title={copy.settings.awayTitle}
        body={copy.settings.needsServer}
        onRetry={checkAgain}
      />
    );
  if (loaded.kind === "ready") return <StorageSizes storage={loaded.data} />;
  if (loaded.kind === "loading")
    return <EmptyState kind="loading" what={copy.settings.theStorage} />;
  return <EmptyState kind="error" what={copy.settings.theStorage} onRetry={retry} />;
}
