import { ArrowClockwiseIcon } from "@/components/icons/phosphor/index.ts";
import type { ReactNode } from "react";
import { Button, type Size } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import styles from "./empty-state.module.css";

export interface EmptyStateActionsProps {
  size: Exclude<Size, "lg">;
  action?: ReactNode;
  onRetry?: () => unknown;
}

export function EmptyStateActions({ size, action, onRetry }: EmptyStateActionsProps) {
  const { busy, run } = useGuarded();
  if (!action && !onRetry) return null;
  return (
    <div className={styles.action}>
      {onRetry && (
        <Button
          variant={size === "sm" ? "outlined" : "primary"}
          size={size}
          icon={ArrowClockwiseIcon}
          busy={busy}
          busyLabel={copy.common.syncing}
          onClick={() => void run(async () => onRetry())}
        >
          {copy.common.tryAgain}
        </Button>
      )}
      {action}
    </div>
  );
}
