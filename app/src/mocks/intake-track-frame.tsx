import { useState, type ReactNode } from "react";
import { ViewTabs, type View } from "@/components/view-tabs/view-tabs.tsx";
import host from "@/shell/screen-host.module.css";
import styles from "./intake-track-mock.module.css";

export function MockFrame({
  title,
  scenarioLabel,
  scenarios,
  children,
}: {
  title: string;
  scenarioLabel: string;
  scenarios: View[];
  children: (scenario: string) => ReactNode;
}) {
  const [scenario, setScenario] = useState(scenarios[0]?.value ?? "");
  return (
    <div className={styles.frame}>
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
        <div className={host.screen}>{children(scenario)}</div>
      </div>
    </div>
  );
}
