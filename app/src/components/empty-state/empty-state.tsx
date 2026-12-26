import styles from "./empty-state.module.css";
import clsx from "clsx";
import type { ReactNode } from "react";
import type { Size } from "@/components/button/button.tsx";
import { ErrorIllustration } from "@/components/illustration/error-illustration.tsx";
import { OfflineIllustration } from "@/components/illustration/offline-illustration.tsx";
import { EmptyStateActions } from "./empty-state-actions.tsx";
import { EmptyStateBody } from "./empty-state-body.tsx";
import { stateTitle } from "@/content/states.ts";

interface BaseProps {
  body?: string;
  size?: Exclude<Size, "lg">;
  action?: ReactNode;
  illustration?: ReactNode;
  steps?: string[];
}

export type EmptyStateProps =
  | (BaseProps & { kind?: "empty"; title: string })
  | (BaseProps & { kind: "loading"; what?: string; title?: string })
  | (BaseProps & { kind: "error"; what?: string; title?: string; onRetry?: () => unknown })
  | (BaseProps & { kind: "offline"; title?: string; onRetry?: () => unknown });

function stateDrawing(kind: NonNullable<EmptyStateProps["kind"]>) {
  if (kind === "error") return <ErrorIllustration />;
  if (kind === "offline") return <OfflineIllustration />;
  return undefined;
}

export function EmptyState(props: EmptyStateProps) {
  const { body, size = "md", action, steps } = props;
  const kind = props.kind ?? "empty";
  const illustration = props.illustration ?? (size === "md" ? stateDrawing(kind) : undefined);
  const retry = props.kind === "error" || props.kind === "offline" ? props.onRetry : undefined;
  const what = props.kind === "loading" || props.kind === "error" ? props.what : undefined;
  return (
    <div
      className={clsx(
        styles.empty,
        size === "sm" && styles.small,
        kind === "loading" && styles.isLoading,
        illustration && styles.illustrated,
      )}
      role={kind === "error" ? "alert" : kind === "loading" ? "status" : undefined}
      aria-busy={kind === "loading" || undefined}
    >
      {illustration}
      <p className={styles.title}>{props.title ?? stateTitle(kind, what)}</p>
      <EmptyStateBody kind={kind} body={body} steps={steps} />
      <EmptyStateActions size={size} action={action} onRetry={retry} />
    </div>
  );
}
