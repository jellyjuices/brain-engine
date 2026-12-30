import clsx from "clsx";
import type { ComponentProps } from "react";
import type { Icon } from "@/components/icons/phosphor/index.ts";
import {
  IconButton as GooseIconButton,
  type IconButtonProps as GooseIconButtonProps,
} from "goose-ds";
import hit from "../hit-area/hit-area.module.css";
import styles from "./icon-button.module.css";

export type IconButtonProps = Omit<ComponentProps<"button">, "children"> & {
  icon: Icon;
  label: string;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  pressed?: boolean;
};

export function IconButton({
  icon: Glyph,
  label,
  variant = "ghost",
  size = "md",
  pressed,
  className,
  ...rest
}: IconButtonProps) {
  return (
    <GooseIconButton
      title={label}
      {...(rest as Omit<GooseIconButtonProps, "label" | "icon">)}
      label={label}
      pressed={pressed}
      variant={variant}
      size={size}
      className={clsx(
        styles.iconButton,
        hit.area,
        styles[variant],
        size !== "md" && styles[size],
        className,
      )}
      icon={
        <Glyph
          aria-hidden
          weight={variant === "primary" ? "bold" : "regular"}
          className={styles.glyph}
        />
      }
    />
  );
}
