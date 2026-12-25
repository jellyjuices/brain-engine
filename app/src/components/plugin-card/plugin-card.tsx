import type { ReactNode } from "react";
import styles from "./plugin-card.module.css";
import { PluginIcon, type PluginIconProps } from "./plugin-icon.tsx";
import { PluginStatus } from "./plugin-status.tsx";

export interface PluginCardProps extends Omit<PluginIconProps, "size"> {
  title: ReactNode;
  does: ReactNode;
  onClick?: () => void;
}

export function PluginCard({ title, does, icon, state, onClick }: PluginCardProps) {
  const inner = (
    <>
      <PluginIcon icon={icon} state={state} />
      <span className={styles.words}>
        <span className={styles.title}>{title}</span>
        <span className={styles.does}>{does}</span>
      </span>
      <PluginStatus state={state} />
    </>
  );
  if (!onClick) return <div className={styles.card}>{inner}</div>;
  return (
    <button type="button" className={styles.card} onClick={onClick}>
      {inner}
    </button>
  );
}
