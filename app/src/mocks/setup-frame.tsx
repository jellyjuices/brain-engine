import { useState, type ReactNode } from "react";
import { Select } from "@/components/select/select.tsx";
import { Toasts } from "@/components/toast/toasts.tsx";
import { Rail } from "@/shell/rail/rail.tsx";
import host from "@/shell/screen-host.module.css";
import styles from "./setup-mock.module.css";

export interface Scenario<S extends string> {
  value: S;
  label: string;
}

export function SetupFrame<S extends string>({
  title,
  about,
  scenarios,
  wide = false,
  rail = false,
  children,
}: {
  title: string;
  about: string;
  scenarios: Scenario<S>[];
  wide?: boolean;
  rail?: boolean;
  children: (scenario: S) => ReactNode;
}) {
  const [scenario, setScenario] = useState(scenarios[0]!.value);
  return (
    <>
      <div className={styles.review}>
        <p className={styles.label}>{title}</p>
        <p className={styles.note}>{about}</p>
        <Select
          label="State to show"
          items={scenarios}
          value={scenario}
          onValueChange={(next) => setScenario(next as S)}
        />
      </div>
      <div className={styles.stage} data-layout={wide ? "wide" : "phone"}>
        {rail && (
          <div className={styles.rail} inert>
            <Rail />
          </div>
        )}
        <div className={host.screenHost}>
          <main key={scenario} className={host.screen} aria-label={title}>
            {children(scenario)}
          </main>
        </div>
      </div>
      <Toasts />
    </>
  );
}
