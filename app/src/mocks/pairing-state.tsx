import clsx from "clsx";
import { EmptyState, type EmptyStateProps } from "@/components/empty-state/empty-state.tsx";
import { OfflineIllustration } from "@/components/illustration/offline-illustration.tsx";
import { PairingDrawing, type PairingDrawingProps } from "./pairing-drawing.tsx";
import styles from "./pairing-state.module.css";

export interface PairingStateProps extends Pick<EmptyStateProps, "body" | "action"> {
  drawing: PairingDrawingProps;
  title: string;
  failed?: boolean;
  offline?: boolean;
}

export function PairingState({ drawing, failed, offline, ...words }: PairingStateProps) {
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
              <PairingDrawing {...drawing} />
            </div>
          )
        }
      />
    </div>
  );
}
