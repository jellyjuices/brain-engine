import clsx from "clsx";
import { Toast as RadixToast } from "radix-ui";
import {
  BellSimpleIcon,
  CheckIcon,
  InfoIcon,
  TrashIcon,
  WarningIcon,
  XIcon,
  type Icon,
} from "@/components/icons/phosphor/index.ts";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import type { ToastAction } from "./toast-store.ts";
import { copy } from "@/content/index.ts";
import { mixGradient } from "@/lib/design/area-mix.ts";
import styles from "./toast.module.css";

export type ToastVariant = "success" | "deleted" | "error" | "warning" | "info" | "neutral";

const icons: Record<ToastVariant, Icon> = {
  success: CheckIcon,
  deleted: TrashIcon,
  error: XIcon,
  warning: WarningIcon,
  info: InfoIcon,
  neutral: BellSimpleIcon,
};

export type ToastViewportProps = ComponentProps<typeof RadixToast.Viewport>;

export function ToastProvider({
  children,
  label,
  piled,
  low,
  viewport,
}: {
  children: ReactNode;
  label?: string;
  piled?: boolean;
  low?: boolean;
  viewport?: ToastViewportProps;
}) {
  return (
    <RadixToast.Provider swipeDirection="right" label={label}>
      {children}
      <RadixToast.Viewport
        {...viewport}
        className={clsx(styles.viewport, low && styles.low, piled && styles.piled)}
      />
    </RadixToast.Provider>
  );
}

export type ToastProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  message: string;
  detail?: string;
  variant?: ToastVariant;
  icon?: Icon;
  areas?: string[];
  actions?: ToastAction[];
  duration?: number;
  inert?: boolean;
  keepOnEscape?: boolean;
  href?: string;
  onLink?: () => void;
};

export function Toast({
  open,
  onOpenChange,
  message,
  detail,
  variant = "success",
  icon,
  areas = [],
  actions = [],
  duration = 5000,
  inert,
  keepOnEscape,
  href,
  onLink,
}: ToastProps) {
  const Glyph = icon ?? icons[variant];
  const words = (
    <>
      <RadixToast.Title className={styles.title}>{message}</RadixToast.Title>
      {detail && (
        <RadixToast.Description className={styles.detail}>{detail}</RadixToast.Description>
      )}
    </>
  );
  return (
    <RadixToast.Root
      className={clsx(styles.toast, styles[variant])}
      open={open}
      onOpenChange={onOpenChange}
      duration={duration}
      type={variant === "error" ? "foreground" : "background"}
      inert={inert}
      onEscapeKeyDown={(e) => keepOnEscape && e.preventDefault()}
    >
      <span
        className={styles.badge}
        style={areas.length ? ({ "--toast-tone": mixGradient(areas) } as CSSProperties) : undefined}
        aria-hidden
      >
        <span className={styles.shape} />
        <Glyph weight="regular" className={styles.icon} />
      </span>
      {href ? (
        <a
          className={clsx(styles.text, styles.link)}
          href={href}
          aria-label={copy.toast.linkLabel(message, detail)}
          onClick={(e) => {
            e.preventDefault();
            onLink?.();
          }}
        >
          {words}
        </a>
      ) : (
        <div className={styles.text}>{words}</div>
      )}
      {actions.map((a) => (
        <RadixToast.Action
          key={a.label}
          className={styles.action}
          altText={a.label}
          aria-label={copy.toast.actionLabel(a.label, message)}
          onClick={a.onClick}
        >
          {a.label}
        </RadixToast.Action>
      ))}
    </RadixToast.Root>
  );
}
