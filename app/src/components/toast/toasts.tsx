import { useSyncExternalStore } from "react";
import { go } from "@/lib/platform/router.ts";
import {
  closeToast,
  pileOpenSnapshot,
  setPileOpen,
  subscribeToasts,
  toastSnapshot,
  type ToastTone,
} from "./toast-store.ts";
import { Toast, ToastProvider, type ToastVariant } from "./toast.tsx";
import styles from "./toast.module.css";
import { useToastPile } from "./use-toast-pile.ts";

const MAX_DEPTH = 2;

const variants: Record<ToastTone, ToastVariant> = {
  offline: "warning",
  error: "error",
  deleted: "deleted",
};

export function Toasts() {
  const items = useSyncExternalStore(subscribeToasts, toastSnapshot);
  const open = useSyncExternalStore(subscribeToasts, pileOpenSnapshot);
  const live = items.filter((t) => !t.leaving).length;
  const pile = useToastPile(open, live);
  const piled = !open && live > 1;
  const frontIndex = items.reduce((last, t, i) => (t.leaving ? last : i), -1);
  const after = (index: number) => items.slice(index + 1).filter((t) => !t.leaving).length;
  return (
    <div className={styles.pile} {...pile.handlers}>
      <ToastProvider piled={piled} viewport={{ ref: pile.viewport }}>
        {items.map((t, index) => (
          <Toast
            key={t.id}
            inert={piled && index !== frontIndex}
            keepOnEscape={open}
            depth={Math.min(after(index), MAX_DEPTH)}
            href={t.href}
            onLink={() => {
              setPileOpen(false);
              if (t.href) go(t.href);
            }}
            open={!t.leaving}
            onOpenChange={(isOpen) => isOpen || closeToast(t.id)}
            message={t.message}
            detail={t.detail}
            variant={t.tone ? variants[t.tone] : "success"}
            actions={t.actions.map((a) => ({
              label: a.label,
              onClick: () => {
                closeToast(t.id);
                pile.restoreFocus();
                a.onClick();
              },
            }))}
            duration={Infinity}
          />
        ))}
      </ToastProvider>
    </div>
  );
}
