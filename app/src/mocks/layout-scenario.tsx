import { useState, type ReactNode } from "react";
import clsx from "clsx";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import { LAYOUT_WORDS } from "./layout-data.ts";
import styles from "./layout-mock.module.css";

export function LayoutScenario({ tools, children }: { tools: ReactNode; children: ReactNode }) {
  const [view, setView] = useState("new");
  return (
    <div className={clsx(styles.frame, view === "new" && styles.m1)}>
      <div className={styles.controls}>
        <p className={styles.label}>{LAYOUT_WORDS.m1}</p>
        <ViewTabs
          views={LAYOUT_WORDS.views}
          value={view}
          onValueChange={setView}
          label={LAYOUT_WORDS.compare}
        />
        {tools}
      </div>
      <div className={styles.stage}>{children}</div>
    </div>
  );
}
