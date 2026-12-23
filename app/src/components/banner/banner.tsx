import { TrayIcon } from "@phosphor-icons/react";
import clsx from "clsx";
import { Banner as GooseBanner } from "goose-ds";
import { Button } from "../button/button.tsx";
import styles from "./banner.module.css";

export type BannerProps = {
  message: string;
  count?: number;
  actionLabel?: string;
  onAction?: () => void;
};

function counted(message: string, count: number) {
  const number = <span className={styles.count}>{count}</span>;
  const [before, ...after] = message.split(String(count));
  if (after.length)
    return (
      <>
        {before}
        {number}
        {after.join(String(count))}
      </>
    );
  return (
    <>
      <span className={clsx(styles.count, styles.countFirst)}>{count}</span>
      {message}
    </>
  );
}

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
      <p className={styles.message}>{count === undefined ? message : counted(message, count)}</p>
    </GooseBanner>
  );
}
