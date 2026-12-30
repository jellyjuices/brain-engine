import { PuzzlePieceIcon, type Icon as PhosphorIcon } from "@/components/icons/phosphor/index.ts";
import clsx from "clsx";
import type { CSSProperties } from "react";
import { Icon } from "@/components/icon/icon.tsx";
import styles from "./plugin-icon.module.css";

export type PluginState = "available" | "connected" | "broken" | "planned";

export interface PluginIconProps {
  state: PluginState;
  icon?: PhosphorIcon | string | null;
  size?: "md" | "lg";
}

const STATE_CLASS: Record<PluginState, string | undefined> = {
  available: undefined,
  connected: styles.isConnected,
  broken: styles.isBroken,
  planned: styles.isPlanned,
};

function maskOf(svg: string) {
  return {
    "--plugin-mask": `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
  } as CSSProperties;
}

export function PluginIcon({ state, icon = PuzzlePieceIcon, size = "md" }: PluginIconProps) {
  return (
    <span
      className={clsx(styles.pluginIcon, size === "lg" && styles.lg, STATE_CLASS[state])}
      aria-hidden="true"
    >
      {typeof icon === "string" ? (
        <span className={styles.mask} style={maskOf(icon)} />
      ) : (
        icon && <Icon icon={icon} />
      )}
    </span>
  );
}
