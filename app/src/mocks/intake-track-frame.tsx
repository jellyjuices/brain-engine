import clsx from "clsx";
import { useState, type ReactNode } from "react";
import { ViewTabs, type View } from "@/components/view-tabs/view-tabs.tsx";
import host from "@/shell/screen-host.module.css";
import styles from "./intake-track-mock.module.css";

export function MockFrame({
  title,
  scenarioLabel,
  scenarios,
  flush = false,
  wide = false,
  children,
}: {
  title: string;
  scenarioLabel: string;
  scenarios: View[];
  flush?: boolean;
  wide?: boolean;
  children: (scenario: string) => ReactNode;
}) {
  const [scenario, setScenario] = useState(scenarios[0]?.value ?? "");
  return (
    <div className={clsx(styles.frame, wide && styles.wide)}>
      <div className={styles.bar}>
        <p className={styles.label}>{title}</p>
        <ViewTabs
          views={scenarios}
          value={scenario}
          onValueChange={setScenario}
          label={scenarioLabel}
        />
      </div>
      <div key={scenario} className={host.screenHost}>
        <div className={clsx(host.screen, flush && host.flush)}>{children(scenario)}</div>
      </div>
    </div>
  );
}
