import clsx from "clsx";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { CircleNotchIcon, type Icon as PhosphorIcon } from "@phosphor-icons/react";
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
  const { variant = "primary", size = "md", block, icon, children, className } = props;
  const classes = clsx(
    styles.button,
    styles[variant],
    size !== "md" && styles[size],
    block && styles.block,
    !children && styles.iconOnly,
    props.busy && styles.busy,
    className,
  );
  if (props.href !== undefined) {
    const {
      variant: _v,
      size: _s,
      block: _b,
      icon: _i,
      className: _c,
      children: _ch,
      ...link
    } = props;
    return (
      <a {...link} className={classes}>
        {icon && <Icon icon={icon} />}
        {children}
      </a>
    );
  }
  const {
    variant: _v,
    size: _s,
    block: _b,
    icon: _i,
    className: _c,
    children: _ch,
    busy,
    type = "button",
    ...rest
  } = props;
  return (
    <button
      type={type}
      {...rest}
      className={classes}
      disabled={rest.disabled || busy}
      aria-busy={busy || undefined}
    >
      {(busy || icon) && <Icon icon={busy || !icon ? CircleNotchIcon : icon} />}
      {children}
    </button>
  );
}
