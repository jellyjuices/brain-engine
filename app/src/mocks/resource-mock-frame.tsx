import clsx from "clsx";
import { useEffect, type ReactNode } from "react";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { ShellFrame } from "@/shell/shell-frame/shell-frame.tsx";
import host from "@/shell/screen-host.module.css";

export function MockFrame({ children }: { children: ReactNode }) {
  useEffect(() => clearToasts, []);
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100dvh" }}>
      <ShellFrame>
        <div className={host.screenHost}>
          <main className={clsx(host.screen, host.padded)}>{children}</main>
        </div>
      </ShellFrame>
      <Toasts />
    </div>
  );
}
