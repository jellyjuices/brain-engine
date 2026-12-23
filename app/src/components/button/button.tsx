import clsx from "clsx";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { Button as GooseButton, type ButtonProps as GooseButtonProps } from "goose-ds";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { Icon } from "@/components/icon/icon.tsx";
import styles from "./button.module.css";

export type ButtonVariant = "primary" | "secondary" | "outlined" | "ghost" | "danger";
export type Size = "sm" | "md" | "lg";

type Look = {
  children?: ReactNode;
  variant?: ButtonVariant;
  size?: Size;
  block?: boolean;
  icon?: PhosphorIcon;
};

type AsButton = Look &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
    busy?: boolean;
    href?: undefined;
  };

type AsLink = Look &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children"> & {
    href: string;
    busy?: undefined;
  };

export type ButtonProps = AsButton | AsLink;

export function Button(props: ButtonProps) {
  const { variant = "primary", size = "md", block, icon, children, className, ...rest } = props;
  const classes = clsx(
    styles.button,
    styles[variant],
    size !== "md" && styles[size],
    block && styles.block,
    !children && styles.iconOnly,
    props.busy && styles.busy,
    className,
  );
  return (
    <GooseButton
      {...(rest as GooseButtonProps)}
      variant={variant === "outlined" ? "outline" : variant}
      size={size}
      className={classes}
      startIcon={icon ? <Icon icon={icon} /> : undefined}
    >
      {children}
    </GooseButton>
  );
}
