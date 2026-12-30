import { TrayIcon, WarningIcon } from "@/components/icons/phosphor/index.ts";
import clsx from "clsx";
import { Banner as GooseBanner } from "goose-ds";
import { Button } from "../button/button.tsx";
import styles from "./banner.module.css";

export type BannerProps = {
  message: string;
  tone?: "default" | "alert";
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

export function Banner({ message, tone = "default", count, actionLabel, onAction }: BannerProps) {
  const alert = tone === "alert";
  const Glyph = alert ? WarningIcon : TrayIcon;
  return (
    <GooseBanner
      className={clsx(styles.banner, alert && styles.alert)}
      live="polite"
      icon={<Glyph aria-hidden weight={alert ? "fill" : "regular"} className={styles.icon} />}
      action={
        actionLabel && (
          <Button variant={alert ? "secondary" : "primary"} size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        )
      }
    >
      <p className={styles.message}>{count === undefined ? message : counted(message, count)}</p>
    </GooseBanner>
  );
}
