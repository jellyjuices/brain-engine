import type { Icon as PhosphorIcon } from "@/components/icons/phosphor/index.ts";
import clsx from "clsx";
import { Icon } from "@/components/icon/icon.tsx";
import styles from "./setup-points.module.css";

export interface SetupPoint {
  icon: PhosphorIcon;
  title: string;
  sub?: string;
}

export interface SetupPointsProps {
  points: SetupPoint[];
  label?: string;
  size?: "sm" | "md";
}

export function SetupPoints({ points, label, size = "md" }: SetupPointsProps) {
  return (
    <ul className={clsx(styles.points, size === "sm" && styles.sm)} aria-label={label}>
      {points.map(({ icon, title, sub }) => (
        <li key={title} className={styles.point}>
          <span className={styles.mark}>
            <Icon icon={icon} />
          </span>
          <p>{title}</p>
          {sub && <p className={styles.sub}>{sub}</p>}
        </li>
      ))}
    </ul>
  );
}
