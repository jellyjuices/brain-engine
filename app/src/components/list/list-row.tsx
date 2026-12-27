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
  variant?: "default" | "primary" | "warning" | "danger";
  size?: "sm" | "md" | "lg";
  href?: string;
  label?: string;
  autoFocus?: boolean;
  hidden?: boolean;
  clamp?: boolean;
  current?: boolean;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  onLongPress?: () => void;
}

function titleText(title: ReactNode, inert: boolean): ReactNode {
  return typeof title === "string" ? <LinkText text={title} inert={inert} /> : title;
}

export function ListRow({
  title,
  sub,
  icon,
  shape,
  state,
  areas,
  end,
  mark,
  variant = "default",
  size = "md",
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
  const openPage = current ? "page" : undefined;
  const className = clsx(
    styles.row,
    styles[size],
    styles[variant],
    busy && styles.busy,
    current && styles.current,
  );
  const inner = (
    <>
      <ListRowStart icon={icon} shape={shape} state={state} areas={areas} checked={checked} />
      <span className={styles.main}>
        <span className={clsx(styles.title, clamp && styles.clamp)}>
          {titleText(title, !!(href || onClick))}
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
        aria-current={openPage}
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
        aria-current={openPage}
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
