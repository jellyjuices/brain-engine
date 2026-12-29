import type { MouseEvent } from "react";
import clsx from "clsx";
import { useLongPress } from "@/hooks/use-long-press.ts";
import styles from "./list-row.module.css";
import { ListRowBody, type ListRowBodyProps } from "./list-row-body.tsx";

export interface ListRowProps extends ListRowBodyProps {
  variant?: "default" | "primary" | "warning" | "danger";
  size?: "sm" | "md" | "lg";
  href?: string;
  label?: string;
  autoFocus?: boolean;
  hidden?: boolean;
  current?: boolean;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  onLongPress?: () => void;
}

function rowClass({ size = "md", variant = "default", busy, current }: Partial<ListRowProps>) {
  return clsx(
    styles.row,
    styles[size],
    styles[variant],
    busy && styles.busy,
    current && styles.current,
  );
}

export function ListRow({
  variant,
  size,
  href,
  label,
  autoFocus,
  hidden,
  current,
  onClick,
  onLongPress,
  ...body
}: ListRowProps) {
  const hold = useLongPress(onLongPress).handlers;
  const className = rowClass({ size, variant, busy: body.busy, current });
  const inner = <ListRowBody {...body} inert={!!(href || onClick)} />;
  const tap = {
    className,
    hidden,
    onClick,
    "aria-label": label,
    "aria-current": current ? ("page" as const) : undefined,
    ...hold,
  };
  if (href)
    return (
      <a href={href} {...tap}>
        {inner}
      </a>
    );
  if (onClick)
    return (
      <button type="button" aria-pressed={body.checked} autoFocus={autoFocus} {...tap}>
        {inner}
      </button>
    );
  return (
    <div className={className} hidden={hidden} aria-busy={body.busy || undefined}>
      {inner}
    </div>
  );
}
