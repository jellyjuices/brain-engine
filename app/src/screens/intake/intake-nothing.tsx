import type { EmptyStateProps } from "@/components/empty-state/empty-state.tsx";
import { copy } from "@/content/index.ts";
import type { IntakeResult } from "@/lib/sync/intake.ts";
import { IntakeEmpty } from "./intake-empty.tsx";

function emptyState(result: IntakeResult | null, onRetry: () => void): EmptyStateProps {
  if (!result) return { kind: "loading", what: copy.intake.what };
  if (result.kind === "error") return { kind: "error", what: copy.intake.what, onRetry };
  if (result.kind === "offline")
    return { kind: "offline", title: copy.common.noServer, body: copy.intake.offlineBody, onRetry };
  return { title: copy.intake.noneTitle, body: copy.intake.noneBody };
}

export interface IntakeNothingProps {
  result: IntakeResult | null;
  onRetry: () => void;
}

export function IntakeNothing({ result, onRetry }: IntakeNothingProps) {
  return <IntakeEmpty {...emptyState(result, onRetry)} />;
}
