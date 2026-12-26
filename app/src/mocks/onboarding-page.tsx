import clsx from "clsx";
import type { ReactNode } from "react";
import { HomeScene, type HomeSceneProps } from "@/components/illustration/home-scene.tsx";
import styles from "./onboarding.module.css";

export interface OnboardingPageProps {
  look: HomeSceneProps;
  rail?: ReactNode;
  working?: boolean;
  children: ReactNode;
}

export function OnboardingPage({ look, rail, working, children }: OnboardingPageProps) {
  const isNight = look.moment === "interview";
  return (
    <main className={clsx(styles.page, working && styles.isWorking, isNight && styles.isNight)}>
      <div className={styles.hero}>
        <div className={styles.ground} />
        <div className={styles.drawing}>
          <HomeScene {...look} />
        </div>
      </div>
      <div className={styles.column}>
        {rail}
        <div className={styles.content}>{children}</div>
      </div>
    </main>
  );
}
