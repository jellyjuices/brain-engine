import clsx from "clsx";
import type { CSSProperties } from "react";
import { Chip as GooseChip } from "goose-ds";
import { XIcon, type Icon } from "@/components/icons/phosphor/index.ts";
import { areaSurface, areaVar, splitAreas } from "@/lib/design/area-mix.ts";
import { copy } from "@/content/index.ts";
import hit from "../hit-area/hit-area.module.css";
import styles from "./chip.module.css";

export type ChipProps = {
  label: string;
  variant?: "tag" | "check" | "accent";
  icon?: Icon;
  ariaLabel?: string;
  pressed?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
  removeLabel?: string;
  disabled?: boolean;
  areas?: string[];
  tint?: string;
};

function tintLook(tint: string | undefined, disabled: boolean | undefined) {
  if (!tint || disabled) return {};
  const style = { "--chip-tint": areaVar(tint, "accent"), background: areaSurface(tint) };
  return { className: styles.tinted, style: style as CSSProperties };
}

export function Chip({
  label,
  variant = "tag",
  icon: Glyph,
  ariaLabel,
  pressed,
  onClick,
  onRemove,
  removeLabel,
  disabled,
  areas,
  tint,
}: ChipProps) {
  const shownDots = splitAreas(areas);
  const look = tintLook(tint, disabled);
  return (
    <GooseChip
      className={clsx(styles.chip, styles[variant], look.className, disabled && styles.disabled)}
      style={look.style}
      classNames={{
        button: clsx(styles.slot, styles.labelSlot, onClick && hit.area),
        label: styles.text,
        remove: clsx(styles.slot, styles.removeSlot, hit.area),
      }}
      aria-label={onClick ? undefined : ariaLabel}
      buttonProps={onClick ? { "aria-label": ariaLabel, "aria-pressed": pressed } : undefined}
      startIcon={Glyph && <Glyph aria-hidden />}
      onClick={onClick}
      disabled={disabled}
      removeLabel={onRemove ? (removeLabel ?? copy.common.remove(label)) : undefined}
      onRemove={onRemove}
      removeIcon={<XIcon weight="bold" aria-hidden />}
    >
      {shownDots.shown.length > 0 && (
        <span className={styles.dots} aria-hidden>
          {shownDots.shown.map((a) => (
            <span key={a} className={styles.dot} style={{ background: areaVar(a, "accent") }} />
          ))}
          {shownDots.extra > 0 && <span className={styles.dotsExtra}>+{shownDots.extra}</span>}
        </span>
      )}
      {label}
    </GooseChip>
  );
}
