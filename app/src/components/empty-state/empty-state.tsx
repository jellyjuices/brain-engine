import styles from "./empty-state.module.css";
import clsx from "clsx";
import type { ReactNode } from "react";
import { Button } from "@/components/button/button.tsx";
import type { Size } from "@/components/button/button.tsx";
import { EmptyStateBody } from "./empty-state-body.tsx";
import { copy } from "@/content/index.ts";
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
  | (BaseProps & { kind: "error"; what?: string; title?: string; onRetry?: () => void })
  | (BaseProps & { kind: "offline"; title?: string });

export function EmptyState(props: EmptyStateProps) {
  const { body, size = "md", action, illustration, steps } = props;
  const kind = props.kind ?? "empty";
  const retry = props.kind === "error" ? props.onRetry : undefined;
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
      {(action || retry) && (
        <div className={styles.action}>
          {action}
          {retry && (
            <Button variant="outlined" onClick={retry}>
              {copy.states.tryAgain}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
