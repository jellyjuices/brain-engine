import { ShieldCheckIcon, WrenchIcon } from "@phosphor-icons/react";
import type { Problem } from "./go-online-data.ts";
import { OnboardingPoints } from "./onboarding-points.tsx";
import styles from "./go-online-mock.module.css";

export function GoOnlineProblem({ what, safe, next }: Problem) {
  return (
    <div className={styles.problem}>
      <p>{what}</p>
      <OnboardingPoints
        size="sm"
        points={[
          { icon: ShieldCheckIcon, title: safe },
          { icon: WrenchIcon, title: next },
        ]}
      />
    </div>
  );
}
