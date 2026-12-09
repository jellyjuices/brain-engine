import { LinkText } from "@/components/link-text/link-text.tsx";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import type { MouseEvent, ReactNode } from "react";
import clsx from "clsx";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { useLongPress } from "@/hooks/use-long-press.ts";
import styles from "./list-row.module.css";
import { KindIcon, type KindIconName } from "@/components/kind-icon/kind-icon.tsx";
import { ListRowEnd, type ListRowEndProps } from "./list-row-end.tsx";

export interface ListRowProps extends ListRowEndProps {
  title: ReactNode;
  sub?: ReactNode;
  icon?: PhosphorIcon;
  shape?: Exclude<KindIconName, "add">;
  variant?: "default" | "primary" | "danger";
  href?: string;
  label?: string;
  autoFocus?: boolean;
  hidden?: boolean;
  checked?: boolean;
  clamp?: boolean;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  onLongPress?: () => void;
}

export function ListRow({
  title,
  sub,
  icon,
  shape,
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
  onClick,
  onLongPress,
}: ListRowProps) {
  const hold = useLongPress(onLongPress).handlers;
  const className = clsx(
    styles.row,
    variant === "primary" && styles.primary,
    variant === "danger" && styles.danger,
    busy && styles.busy,
  );
  const inner = (
    <>
      {checked !== undefined && <Checkbox shape="square" checked={checked} />}
      {icon && shape && <KindIcon name={shape} icon={icon} />}
      {icon && !shape && (
        <span className={styles.icon}>
          <Icon icon={icon} />
        </span>
      )}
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
