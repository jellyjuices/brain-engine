import { PuzzlePieceIcon, type Icon as PhosphorIcon } from "@phosphor-icons/react";
import clsx from "clsx";
import { Icon } from "@/components/icon/icon.tsx";
import styles from "./plugin-icon.module.css";

export type PluginState = "available" | "connected" | "broken" | "planned";

export interface PluginIconProps {
  state: PluginState;
  icon?: PhosphorIcon | null;
  size?: "md" | "lg";
}

const STATE_CLASS: Record<PluginState, string | undefined> = {
  available: undefined,
  connected: styles.isConnected,
  broken: styles.isBroken,
  planned: styles.isPlanned,
};

export function PluginIcon({ state, icon = PuzzlePieceIcon, size = "md" }: PluginIconProps) {
  return (
    <span
      className={clsx(styles.pluginIcon, size === "lg" && styles.lg, STATE_CLASS[state])}
      aria-hidden="true"
    >
      <span className={styles.socket} />
      <span className={styles.plug}>{icon && <Icon icon={icon} />}</span>
    </span>
  );
}
