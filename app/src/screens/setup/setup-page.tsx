import clsx from "clsx";
import type { ReactNode } from "react";
import { HomeScene, type HomeSceneProps } from "@/components/illustration/home-scene.tsx";
import styles from "./setup-page.module.css";
import { useStepFocus } from "./use-step-focus.ts";

export interface SetupPageProps {
  look: HomeSceneProps;
  step: string;
  rail?: ReactNode;
  working?: boolean;
  children: ReactNode;
}

export function SetupPage({ look, step, rail, working, children }: SetupPageProps) {
  const content = useStepFocus(step);
  const isNight = look.moment === "interview";
  return (
    <div className={styles.stage}>
      <div className={clsx(styles.page, working && styles.isWorking, isNight && styles.isNight)}>
        <div className={styles.hero}>
          <div className={styles.ground} />
          <div className={styles.drawing}>
            <HomeScene {...look} />
          </div>
        </div>
        <div className={styles.column}>
          {rail}
          <div ref={content} className={styles.content}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
