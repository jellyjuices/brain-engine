import { ShieldCheckIcon, WrenchIcon } from "@/components/icons/phosphor/index.ts";
import { SetupPoints } from "./setup-points.tsx";
import styles from "./setup-problem.module.css";

export interface SetupProblemProps {
  what: string;
  safe: string;
  next: string;
}

export function SetupProblem({ what, safe, next }: SetupProblemProps) {
  return (
    <div className={styles.problem} role="alert">
      <p>{what}</p>
      <SetupPoints
        size="sm"
        points={[
          { icon: ShieldCheckIcon, title: safe },
          { icon: WrenchIcon, title: next },
        ]}
      />
    </div>
  );
}
