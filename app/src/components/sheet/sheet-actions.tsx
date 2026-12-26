import clsx from "clsx";
import type { ReactNode } from "react";
import styles from "./sheet-actions.module.css";

export function SheetActions({
  inline = false,
  children,
}: {
  inline?: boolean;
  children: ReactNode;
}) {
  return <div className={clsx(styles.actions, inline && styles.inline)}>{children}</div>;
}
