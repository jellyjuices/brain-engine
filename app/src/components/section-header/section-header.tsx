import styles from "./section-header.module.css";
import clsx from "clsx";
import type { ReactNode } from "react";

export type SectionHeaderProps = {
  title: string;
  count?: number;
  tone?: "default" | "late";
  size?: "sm" | "md";
  action?: ReactNode;
  as?: "h2" | "h3";
};

export const SectionHeader = ({
  title: text,
  count,
  tone = "default",
  size = "md",
  action,
  as: Heading = "h2",
}: SectionHeaderProps) => (
  <div
    className={clsx(
      styles.sectionHeader,
      size === "sm" && styles.sm,
      tone === "late" && styles.isLate,
    )}
  >
    <Heading className={styles.title}>
      {text}
      {count !== undefined && <span className={styles.countBadge}>{count}</span>}
    </Heading>
    {action && <div className={styles.actionBox}>{action}</div>}
  </div>
);
