import { SetupPoints, type SetupPointsProps } from "@/screens/setup/setup-points.tsx";
import styles from "./onboarding-points.module.css";

export type { SetupPoint as Point } from "@/screens/setup/setup-points.tsx";

export function OnboardingPoints(props: SetupPointsProps) {
  return (
    <div className={styles.points}>
      <SetupPoints {...props} />
    </div>
  );
}
