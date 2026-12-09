import styles from "./kind-icon.module.css";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import clsx from "clsx";
import { Icon } from "@/components/icon/icon.tsx";
import type { KindName } from "@/lib/notes/kinds.ts";

export type KindIconName = "add" | KindName;

export interface KindIconProps {
  name: KindIconName;
  icon?: PhosphorIcon;
  size?: "md" | "lg";
  variant?: "default" | "primary" | "secondary";
}

export function KindIcon({ name, icon, size = "md", variant = "default" }: KindIconProps) {
  return (
    <span
      className={clsx(
        styles.shape,
        name === "group" && styles.shapeHouse,
        size === "lg" && styles.shapeLg,
        variant === "primary" && styles.shapePrimary,
        variant === "secondary" && styles.shapeSecondary,
      )}
    >
      <span
        className={styles.shapeBg}
        style={{ clipPath: `var(--shape-kind-${name}, var(--shape-kind-other))` }}
      />
      {icon && <Icon icon={icon} />}
    </span>
  );
}
