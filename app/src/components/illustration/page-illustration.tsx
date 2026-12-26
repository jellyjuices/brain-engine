import type { ReactNode } from "react";
import { closedCurve } from "./curve.ts";
import { LINE } from "./ink.tsx";
import styles from "./illustration.module.css";

const GROUND = closedCurve(
  "6,124 18,56 72,16 168,8 272,10 336,48 354,116 342,190 284,230 184,236 76,232 20,192",
);

export function PageIllustration({ children }: { children: ReactNode }) {
  return (
    <svg
      className={styles.illustration}
      viewBox="0 0 360 244"
      strokeWidth={LINE}
      aria-hidden="true"
    >
      <path className={styles.ground} d={GROUND} />
      {children}
    </svg>
  );
}
