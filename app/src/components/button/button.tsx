import clsx from "clsx";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { Button as GooseButton, type ButtonProps as GooseButtonProps } from "goose-ds";
import type { Icon as PhosphorIcon } from "@/components/icons/phosphor/index.ts";
import { CloudflareIcon } from "@/components/icon/cloudflare-icon.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import styles from "./button.module.css";

export type ButtonVariant = "primary" | "secondary" | "outlined" | "ghost" | "danger";
export type ButtonBrand = "cloudflare";
export type Size = "sm" | "md" | "lg";

type Look = {
  children?: ReactNode;
  variant?: ButtonVariant;
  brand?: ButtonBrand;
  size?: Size;
  block?: boolean;
  icon?: PhosphorIcon;
};

type AsButton = Look &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
    busy?: boolean;
    busyLabel?: string;
    href?: undefined;
  };

type AsLink = Look &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children"> & {
    href: string;
    busy?: undefined;
    busyLabel?: undefined;
  };

export type ButtonProps = AsButton | AsLink;

function startIcon(icon?: PhosphorIcon, brand?: ButtonBrand) {
  if (icon) return <Icon icon={icon} />;
  return brand && <CloudflareIcon />;
}

export function Button(props: ButtonProps) {
  const {
    variant = "primary",
    brand,
    size = "md",
    block,
    icon,
    busyLabel,
    children,
    className,
    ...rest
  } = props;
  const start = startIcon(icon, brand);
  const wordless = !!props.busy && !!busyLabel;
  const classes = clsx(
    styles.button,
    styles[variant],
    brand && styles[brand],
    size !== "md" && styles[size],
    block && styles.block,
    !children && styles.iconOnly,
    props.busy && styles.busy,
    wordless && styles.wordless,
    wordless && start && styles.hadIcon,
    className,
  );
  return (
    <GooseButton
      {...(rest as GooseButtonProps)}
      {...(wordless && { "aria-label": busyLabel })}
      variant={variant === "outlined" ? "outline" : variant}
      size={size}
      className={classes}
      startIcon={start}
    >
      {children}
    </GooseButton>
  );
}
