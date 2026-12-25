import { LinkText } from "@/components/link-text/link-text.tsx";
import type { MouseEvent, ReactNode } from "react";
import clsx from "clsx";
import { useLongPress } from "@/hooks/use-long-press.ts";
import styles from "./list-row.module.css";
import { ListRowEnd, type ListRowEndProps } from "./list-row-end.tsx";
import { ListRowStart, type ListRowStartProps } from "./list-row-start.tsx";

export interface ListRowProps extends ListRowStartProps, ListRowEndProps {
  title: ReactNode;
  sub?: ReactNode;
  variant?: "default" | "primary" | "danger";
  href?: string;
  label?: string;
  autoFocus?: boolean;
  hidden?: boolean;
  clamp?: boolean;
  current?: boolean;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  onLongPress?: () => void;
}

export function ListRow({
  title,
  sub,
  icon,
  shape,
  areas,
  end,
  mark,
  variant = "default",
  chevron,
  href,
  label,
  autoFocus,
  hidden,
  busy,
  checked,
  clamp,
  current,
  onClick,
  onLongPress,
}: ListRowProps) {
  const hold = useLongPress(onLongPress).handlers;
  const className = clsx(
    styles.row,
    variant === "primary" && styles.primary,
    variant === "danger" && styles.danger,
    busy && styles.busy,
    current && styles.current,
  );
  const inner = (
    <>
      <ListRowStart icon={icon} shape={shape} areas={areas} checked={checked} />
      <span className={styles.main}>
        <span className={clsx(styles.title, clamp && styles.clamp)}>
          {typeof title === "string" ? (
            <LinkText text={title} inert={!!(href || onClick)} />
          ) : (
            title
          )}
        </span>
        {sub && <span className={styles.sub}>{sub}</span>}
      </span>
      <ListRowEnd end={end} mark={mark} busy={busy} chevron={chevron} />
    </>
  );
  if (href)
    return (
      <a
        className={className}
        href={href}
        aria-label={label}
        aria-current={current ? "page" : undefined}
        hidden={hidden}
        onClick={onClick}
        {...hold}
      >
        {inner}
      </a>
    );
  if (onClick)
    return (
      <button
        className={className}
        type="button"
        aria-label={label}
        aria-pressed={checked}
        aria-current={current ? "page" : undefined}
        autoFocus={autoFocus}
        hidden={hidden}
        onClick={onClick}
        {...hold}
      >
        {inner}
      </button>
    );
  return (
    <div className={className} hidden={hidden} aria-busy={busy || undefined}>
      {inner}
    </div>
  );
}
