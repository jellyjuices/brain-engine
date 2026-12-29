import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { SkeletonList } from "@/components/skeleton-list/skeleton-list.tsx";
import { copy } from "@/content/index.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";

export interface DevicesNotLoadedProps {
  kind: Loaded<unknown>["kind"];
  onRetry: () => unknown;
}

export function DevicesNotLoaded({ kind, onRetry }: DevicesNotLoadedProps) {
  if (kind === "loading" || kind === "missing")
    return <SkeletonList shapes={["device", "device", "device"]} label={copy.devices.loading} />;
  if (kind === "offline")
    return <EmptyState kind="offline" body={copy.devices.listOffline} onRetry={onRetry} />;
  return (
    <EmptyState
      kind="error"
      what={copy.devices.yours}
      body={copy.devices.errorBody}
      onRetry={onRetry}
    />
  );
}
