import styles from "./shell-frame.module.css";
import type { ReactNode } from "react";
import clsx from "clsx";
import { AddPanel } from "@/components/add-panel/add-panel.tsx";
import { Rail } from "@/shell/rail/rail.tsx";
import { MAIN_ID, SkipLink } from "@/shell/skip-link/skip-link.tsx";
import { TabBar } from "@/shell/tab-bar/tab-bar.tsx";
import { showsTabBar } from "@/shell/tab-bar/tab-bar-screens.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { useShellLayout } from "@/shell/use-shell-layout.ts";

export function ShellFrame({ children }: { children: ReactNode }) {
  const layout = useShellLayout();
  const wide = layout === "wide";
  const tabs = showsTabBar(useRoute());
  return (
    <div className={clsx(styles.shell, wide && styles.wide)} data-layout={layout}>
      <SkipLink />
      {wide && <Rail />}
      <div id={MAIN_ID} className={styles.main} tabIndex={-1}>
        {children}
      </div>
      {!wide && (tabs ? <TabBar /> : <AddPanel layout="page" />)}
    </div>
  );
}
