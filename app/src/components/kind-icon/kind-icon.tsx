import styles from "./kind-icon.module.css";
import {
  CircleNotchIcon,
  WarningIcon,
  type Icon as PhosphorIcon,
} from "@/components/icons/phosphor/index.ts";
import clsx from "clsx";
import { Icon } from "@/components/icon/icon.tsx";
import { copy } from "@/content/index.ts";
import type { KindName } from "@/lib/notes/kinds.ts";

export type KindIconName = "add" | KindName;
export type KindIconState = "busy" | "failed";

export interface KindIconProps {
  name: KindIconName;
  icon?: PhosphorIcon;
  size?: "md" | "lg" | "xl";
  variant?: "default" | "primary" | "secondary";
  state?: KindIconState;
}

const SIZES = { md: undefined, lg: styles.shapeLg, xl: styles.shapeXl };

export function KindIcon({ name, icon, size = "md", variant = "default", state }: KindIconProps) {
  if (state)
    return (
      <span
        role="img"
        aria-label={state === "busy" ? copy.states.stepBusy : copy.states.problem}
        className={clsx(styles.shape, SIZES[size], styles[state])}
      >
        {state === "busy" ? (
          <Icon icon={CircleNotchIcon} />
        ) : (
          <Icon icon={WarningIcon} weight="fill" />
        )}
      </span>
    );
  return (
    <span
      className={clsx(
        styles.shape,
        name === "group" && styles.shapeHouse,
        SIZES[size],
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
