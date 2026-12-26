import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import clsx from "clsx";
import { Icon } from "@/components/icon/icon.tsx";
import styles from "./onboarding-points.module.css";

export interface Point {
  icon: PhosphorIcon;
  title: string;
  sub?: string;
}

export interface OnboardingPointsProps {
  points: Point[];
  label?: string;
  size?: "sm" | "md";
}

export function OnboardingPoints({ points, label, size = "md" }: OnboardingPointsProps) {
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
