import { ShieldCheckIcon } from "@phosphor-icons/react";
import { Icon } from "@/components/icon/icon.tsx";
import type { Problem } from "./go-online-data.ts";
import styles from "./go-online-mock.module.css";

export function GoOnlineProblem({ what, safe, next }: Problem) {
  return (
    <div className={styles.problem}>
      <p>{what}</p>
      <p className={styles.safe}>
        <Icon icon={ShieldCheckIcon} weight="fill" />
        {safe}
      </p>
      <p className={styles.next}>{next}</p>
    </div>
  );
}
