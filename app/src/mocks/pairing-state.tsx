import clsx from "clsx";
import { EmptyState, type EmptyStateProps } from "@/components/empty-state/empty-state.tsx";
import { PairingDrawing, type PairingDrawingProps } from "./pairing-drawing.tsx";
import styles from "./pairing-state.module.css";

export interface PairingStateProps extends Pick<EmptyStateProps, "body" | "action"> {
  drawing: PairingDrawingProps;
  title: string;
  failed?: boolean;
}

export function PairingState({ drawing, failed, ...words }: PairingStateProps) {
  return (
    <div className={clsx(failed && styles.failed)} aria-live="polite">
      <EmptyState
        {...words}
        kind={failed ? "error" : "empty"}
        illustration={
          <div className={styles.ground}>
            <div className={styles.drawing}>
              <PairingDrawing {...drawing} />
            </div>
          </div>
        }
      />
    </div>
  );
}
