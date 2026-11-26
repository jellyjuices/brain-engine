import clsx from "clsx";
import type { ReactNode } from "react";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import styles from "./found-check.module.css";

export function KeepRow({
  label,
  kept,
  onToggle,
  children,
}: {
  label: string;
  kept: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className={clsx(styles.keepRow, !kept && styles.isRemoved)}>
      <Checkbox shape="square" checked={kept} label={label} onCheckedChange={onToggle} />
      <div className={styles.keepItem}>{children}</div>
    </div>
  );
}
