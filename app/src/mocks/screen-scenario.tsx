import { useState, type ReactNode } from "react";
import { Toasts } from "@/components/toast/toasts.tsx";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import screen from "@/shell/screen-host.module.css";
import { useShellLayout } from "@/shell/use-shell-layout.ts";
import styles from "./screen-scenario.module.css";

export function ScreenScenario<T extends string>({
  title,
  pick,
  scenarios,
  children,
}: {
  title: string;
  pick: string;
  scenarios: { value: T; label: string }[];
  children: (scenario: T) => ReactNode;
}) {
  const [scenario, setScenario] = useState(scenarios[0]!.value);
  const layout = useShellLayout();
  return (
    <div className={styles.frame} data-layout={layout === "wide" ? "wide" : "phone"}>
      <div className={styles.notes}>
        <p className={styles.label}>{title}</p>
        <p className={styles.pick}>{pick}</p>
      </div>
      <ViewTabs
        views={scenarios}
        value={scenario}
        onValueChange={(next) => setScenario(next as T)}
        label="What to show"
      />
      <div className={screen.screenHost}>
        <main key={scenario} className={screen.screen} aria-label={title}>
          {children(scenario)}
        </main>
      </div>
      <Toasts />
    </div>
  );
}
