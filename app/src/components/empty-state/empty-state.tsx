import styles from "./empty-state.module.css";
import clsx from "clsx";
import type { ReactNode } from "react";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import type { Size } from "@/components/button/button.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { EmptyStateBody } from "./empty-state-body.tsx";
import { copy } from "@/content/index.ts";
import { stateTitle } from "@/content/states.ts";

interface BaseProps {
  body?: string;
  size?: Exclude<Size, "lg">;
  action?: ReactNode;
  icon?: PhosphorIcon;
  illustration?: ReactNode;
  steps?: string[];
}

export type EmptyStateProps =
  | (BaseProps & { kind?: "empty"; title: string })
  | (BaseProps & { kind: "loading"; what?: string; title?: string })
  | (BaseProps & { kind: "error"; what?: string; title?: string; onRetry?: () => void })
  | (BaseProps & { kind: "offline"; title?: string });

function EmptyStateActions({ action, onRetry }: { action?: ReactNode; onRetry?: () => void }) {
  if (!action && !onRetry) return null;
  return (
    <div className={styles.action}>
      {action}
      {onRetry && (
        <Button variant="outlined" onClick={onRetry}>
          {copy.states.tryAgain}
        </Button>
      )}
    </div>
  );
}

export function EmptyState(props: EmptyStateProps) {
  const { body, size = "md", action, icon, illustration, steps } = props;
  const kind = props.kind ?? "empty";
  const retry = props.kind === "error" ? props.onRetry : undefined;
  const what = props.kind === "loading" || props.kind === "error" ? props.what : undefined;
  return (
    <div
      className={clsx(
        styles.empty,
        size === "sm" && styles.small,
        kind === "loading" && styles.isLoading,
        (icon || illustration) && styles.illustrated,
      )}
      role={kind === "error" ? "alert" : kind === "loading" ? "status" : undefined}
      aria-busy={kind === "loading" || undefined}
    >
      {icon && (
        <span className={styles.icon}>
          <Icon icon={icon} weight="light" />
        </span>
      )}
      {illustration}
      <p className={styles.title}>{props.title ?? stateTitle(kind, what)}</p>
      <EmptyStateBody kind={kind} body={body} steps={steps} />
      <EmptyStateActions action={action} onRetry={retry} />
    </div>
  );
}
