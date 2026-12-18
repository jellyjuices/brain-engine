import { TrayIcon } from "@phosphor-icons/react";
import { Banner as GooseBanner } from "goose-ds";
import { Button } from "../button/button.tsx";
import styles from "./banner.module.css";

export type BannerProps = {
  message: string;
  count?: number;
  actionLabel?: string;
  onAction?: () => void;
};

export function Banner({ message, count, actionLabel, onAction }: BannerProps) {
  return (
    <GooseBanner
      className={styles.banner}
      live="polite"
      icon={<TrayIcon aria-hidden className={styles.icon} />}
      action={
        actionLabel && (
          <Button variant="primary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        )
      }
    >
      <p className={styles.message}>
        {count !== undefined && <span className={styles.count}>{count}</span>}
        {message}
      </p>
    </GooseBanner>
  );
}
