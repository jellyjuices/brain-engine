import { useState, type ReactNode } from "react";
import { Toasts } from "@/components/toast/toasts.tsx";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import { ONBOARDING_WORDS } from "./onboarding-words.ts";
import styles from "./onboarding.module.css";

export interface OnboardingFrameProps<Scene extends string> {
  label: string;
  note?: string;
  scenes: { value: Scene; label: string }[];
  children: (scene: Scene, onAgain: () => void) => ReactNode;
}

export function OnboardingFrame<Scene extends string>({
  label,
  note,
  scenes,
  children,
}: OnboardingFrameProps<Scene>) {
  const [scene, setScene] = useState(scenes[0]!.value);
  const [run, setRun] = useState(0);
  return (
    <div className={styles.frame}>
      <div className={styles.bar}>
        <p className={styles.label}>{label}</p>
        <ViewTabs
          views={scenes}
          value={scene}
          onValueChange={(next) => setScene(next as Scene)}
          label={ONBOARDING_WORDS.scenario}
        />
        {note && <p className={styles.note}>{note}</p>}
      </div>
      <div key={`${scene} ${run}`} className={styles.stage}>
        {children(scene, () => setRun(run + 1))}
      </div>
      <Toasts />
    </div>
  );
}
