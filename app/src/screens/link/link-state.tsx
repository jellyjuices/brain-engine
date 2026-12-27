import clsx from "clsx";
import { EmptyState, type EmptyStateProps } from "@/components/empty-state/empty-state.tsx";
import { OfflineIllustration } from "@/components/illustration/offline-illustration.tsx";
import { LinkDrawing, type LinkDrawingProps } from "./link-drawing.tsx";
import styles from "./link-state.module.css";

export interface LinkStateProps extends Pick<EmptyStateProps, "body" | "action"> {
  drawing: LinkDrawingProps;
  title: string;
  failed?: boolean;
  offline?: boolean;
}

export function LinkState({ drawing, failed, offline, ...words }: LinkStateProps) {
  return (
    <div className={clsx(failed && styles.failed)} aria-live="polite">
      <EmptyState
        {...words}
        kind={failed ? "error" : "empty"}
        illustration={
          offline ? (
            <OfflineIllustration />
          ) : (
            <div className={styles.drawing}>
              <LinkDrawing {...drawing} />
            </div>
          )
        }
      />
    </div>
  );
}
