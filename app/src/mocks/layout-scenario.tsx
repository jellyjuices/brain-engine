import { useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import clsx from "clsx";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import { copy } from "@/content/index.ts";
import { LAYOUT_WORDS } from "./layout-data.ts";
import styles from "./layout-mock.module.css";

export type LayoutOption = "m1" | "n1" | "n2" | "p1" | "q1" | "q2" | "r1";

function holdClick(event: MouseEvent<HTMLElement>) {
  const target = event.target as Element;
  if (target.closest("a")) event.preventDefault();
  if (!target.closest(`button[aria-label="${copy.common.save}"]`)) return;
  event.stopPropagation();
  event.currentTarget
    .querySelector<HTMLButtonElement>(`[data-mode] > button[aria-label="${copy.common.close}"]`)
    ?.click();
}

function holdSaveKey(event: KeyboardEvent) {
  if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey)) return;
  event.preventDefault();
  event.stopPropagation();
}

export function LayoutScenario({
  option,
  tools,
  children,
}: {
  option: LayoutOption;
  tools?: ReactNode;
  children: ReactNode;
}) {
  const [view, setView] = useState("new");
  return (
    <div
      className={clsx(styles.frame, view === "new" && styles[option])}
      onClickCapture={holdClick}
      onKeyDownCapture={holdSaveKey}
    >
      <div className={styles.controls}>
        <p className={styles.label}>{LAYOUT_WORDS[option]}</p>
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
