import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { copy } from "@/content/index.ts";

export interface SetupLoadStateProps {
  kind: "loading" | "offline" | "missing" | "error";
  what: string;
  onRetry: () => void;
}

export function SetupLoadState({ kind, what, onRetry }: SetupLoadStateProps) {
  if (kind === "loading") return <EmptyState kind="loading" what={what} />;
  if (kind !== "offline") return <EmptyState kind="error" what={what} onRetry={onRetry} />;
  return (
    <EmptyState
      kind="offline"
      title={copy.common.noServer}
      body={copy.setup.noServerBody}
      onRetry={onRetry}
    />
  );
}
