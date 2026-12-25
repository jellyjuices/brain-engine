import clsx from "clsx";
import { useState, type ReactNode } from "react";
import { Toasts } from "@/components/toast/toasts.tsx";
import { ViewTabs, type View } from "@/components/view-tabs/view-tabs.tsx";
import styles from "./settings-page-frame.module.css";

export function MockFrame({
  title,
  views,
  wide,
  onView,
  children,
}: {
  title: string;
  views: View[];
  wide?: boolean;
  onView?: (view: string) => void;
  children: (view: string) => ReactNode;
}) {
  const [view, setView] = useState(views[0]?.value ?? "");

  function show(next: string) {
    onView?.(next);
    setView(next);
  }

  return (
    <main className={clsx(styles.frame, wide && styles.wide)}>
      <p className={styles.label}>{title}</p>
      <ViewTabs views={views} value={view} onValueChange={show} label="Sample data" />
      <div key={view}>{children(view)}</div>
      <Toasts />
    </main>
  );
}
