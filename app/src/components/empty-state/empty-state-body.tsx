import { copy } from "@/content/index.ts";
import { OfflineBody } from "./offline-body.tsx";
import styles from "./empty-state.module.css";

export interface EmptyStateBodyProps {
  kind: "empty" | "loading" | "error" | "offline";
  body?: string;
  steps?: string[];
}

export function EmptyStateBody({ kind, body, steps }: EmptyStateBodyProps) {
  const text = kind === "error" && !body ? copy.states.errorBody : body;
  return (
    <>
      {kind === "offline" && !body ? (
        <OfflineBody className={styles.body} />
      ) : (
        text && <p className={styles.body}>{text}</p>
      )}
      {steps && (
        <ol className={styles.steps}>
          {steps.map((step) => (
            <li key={step} className={styles.step}>
              {step}
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
