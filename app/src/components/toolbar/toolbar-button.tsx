import styles from "./toolbar.module.css";
import clsx from "clsx";
import { Icon } from "@/components/icon/icon.tsx";
import type { Icon as PhosphorIcon } from "@/components/icons/phosphor/index.ts";

export function ToolbarButton({
  icon,
  label,
  pressed,
  onClick,
}: {
  icon: PhosphorIcon;
  label: string;
  pressed?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={clsx(styles.tool, pressed && styles.isPressed)}
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
    >
      <Icon icon={icon} />
      <span>{label}</span>
    </button>
  );
}
