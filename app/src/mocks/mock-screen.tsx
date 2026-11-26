import type { ReactNode } from "react";
import host from "@/shell/screen-host.module.css";
import styles from "./found-check.module.css";

export function MockScreen({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.frame}>
      <div className={host.screenHost}>
        <main className={host.screen} aria-label={label}>
          {children}
        </main>
      </div>
    </div>
  );
}
