import host from "@/shell/screen-host.module.css";
import shell from "@/shell/shell-frame/shell-frame.module.css";
import styles from "./one-editor.module.css";
import clsx from "clsx";
import { useEffect, type ReactNode } from "react";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { ShellFrame } from "@/shell/shell-frame/shell-frame.tsx";
import { TabBar } from "@/shell/tab-bar/tab-bar.tsx";
import { copy } from "@/content/index.ts";

export function MockFrame({
  wide,
  editing,
  children,
}: {
  wide: boolean;
  editing: boolean;
  children: ReactNode;
}) {
  useEffect(() => clearToasts, []);
  const screen = (
    <div className={host.screenHost}>
      <main
        className={clsx(host.screen, editing ? host.flush : host.padded)}
        aria-label={copy.nav.note}
      >
        {children}
      </main>
    </div>
  );
  return (
    <div className={styles.frame}>
      {wide ? (
        <ShellFrame>{screen}</ShellFrame>
      ) : (
        <div className={shell.shell}>
          <div className={shell.main}>{screen}</div>
          <TabBar />
        </div>
      )}
      <Toasts />
    </div>
  );
}
