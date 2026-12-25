import type { ReactNode } from "react";
import clsx from "clsx";
import screen from "@/shell/screen-host.module.css";

export function LayoutPage({ children }: { children: ReactNode }) {
  return (
    <div className={screen.screenHost}>
      <main className={clsx(screen.screen, screen.flush)}>{children}</main>
    </div>
  );
}
