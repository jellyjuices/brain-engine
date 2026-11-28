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
} from "@phosphor-icons/react";
import type { ComponentProps, ReactNode } from "react";
import type { ToastAction } from "./toast-store.ts";
import { copy } from "@/content/index.ts";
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
  viewport,
}: {
  children: ReactNode;
  label?: string;
  piled?: boolean;
  viewport?: ToastViewportProps;
}) {
  return (
    <RadixToast.Provider swipeDirection="right" label={label}>
      {children}
      <RadixToast.Viewport {...viewport} className={clsx(styles.viewport, piled && styles.piled)} />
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
  actions?: ToastAction[];
  duration?: number;
  inert?: boolean;
  keepOnEscape?: boolean;
};

export function Toast({
  open,
  onOpenChange,
  message,
  detail,
  variant = "success",
  icon,
  actions = [],
  duration = 5000,
  inert,
  keepOnEscape,
}: ToastProps) {
  const Glyph = icon ?? icons[variant];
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
      <span className={styles.badge} aria-hidden>
        <span className={styles.shape} />
        <Glyph weight="regular" className={styles.icon} />
      </span>
      <div className={styles.text}>
        <RadixToast.Title className={styles.title}>{message}</RadixToast.Title>
        {detail && (
          <RadixToast.Description className={styles.detail}>{detail}</RadixToast.Description>
        )}
      </div>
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
