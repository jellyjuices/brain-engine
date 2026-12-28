import clsx from "clsx";
import type { ReactNode } from "react";
import { HomeScene, type HomeSceneProps } from "@/components/illustration/home-scene.tsx";
import page from "@/screens/setup/setup-page.module.css";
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
    <main className={clsx(page.page, working && page.isWorking, isNight && styles.isNight)}>
      <div className={page.hero}>
        <div className={clsx(page.ground, styles.ground)} />
        <div className={page.drawing}>
          <HomeScene {...look} />
        </div>
      </div>
      <div className={clsx(page.column, styles.column)}>
        {rail}
        <div className={page.content}>{children}</div>
      </div>
    </main>
  );
}
