import { ArrowClockwiseIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { SkeletonCards } from "@/components/skeleton-list/skeleton-cards.tsx";
import { copy } from "@/content/index.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";

const words = copy.plugins;

export interface PluginsNotLoadedProps {
  kind: Loaded<unknown>["kind"];
  cards?: number;
  onRetry: () => Promise<unknown>;
}

function OfflinePlugins({ onRetry }: Pick<PluginsNotLoadedProps, "onRetry">) {
  const { busy, run } = useGuarded();
  return (
    <EmptyState
      kind="offline"
      title={copy.settings.awayTitle}
      body={words.offlineBody}
      action={
        <Button
          icon={ArrowClockwiseIcon}
          busy={busy}
          busyLabel={words.checking}
          disabled={busy}
          onClick={() => void run(onRetry)}
        >
          {copy.common.tryAgain}
        </Button>
      }
    />
  );
}

export function PluginsNotLoaded({ kind, cards = 6, onRetry }: PluginsNotLoadedProps) {
  if (kind === "offline") return <OfflinePlugins onRetry={onRetry} />;
  if (kind === "error" || kind === "missing")
    return <EmptyState kind="error" what={words.yours} onRetry={onRetry} />;
  return <SkeletonCards count={cards} label={copy.states.loading(words.yours)} />;
}
