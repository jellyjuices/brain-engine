import {
  CheckCircleIcon,
  ClockIcon,
  WarningIcon,
  type Icon as PhosphorIcon,
} from "@/components/icons/phosphor/index.ts";
import clsx from "clsx";
import { Icon } from "@/components/icon/icon.tsx";
import { copy } from "@/content/index.ts";
import styles from "./plugin-card.module.css";
import type { PluginState } from "./plugin-icon.tsx";

const LOOKS: Record<
  Exclude<PluginState, "available">,
  { icon: PhosphorIcon; look?: string; filled?: boolean }
> = {
  connected: { icon: CheckCircleIcon, look: styles.isConnected, filled: true },
  broken: { icon: WarningIcon, look: styles.isBroken, filled: true },
  planned: { icon: ClockIcon },
};

export function PluginStatus({ state }: { state: PluginState }) {
  if (state === "available") return null;
  const { icon, look, filled } = LOOKS[state];
  return (
    <span className={clsx(styles.status, look)}>
      <Icon icon={icon} weight={filled ? "fill" : undefined} />
      {copy.plugins.states[state]}
    </span>
  );
}
