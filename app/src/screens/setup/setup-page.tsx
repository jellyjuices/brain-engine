import clsx from "clsx";
import { useEffect, useRef, type ReactNode } from "react";
import { HomeScene, type HomeMoment } from "@/components/illustration/home-scene.tsx";
import styles from "./setup-page.module.css";

export interface SetupPageProps {
  moment: HomeMoment;
  step: string;
  working?: boolean;
  children: ReactNode;
}

export function SetupPage({ moment, step, working, children }: SetupPageProps) {
  const content = useRef<HTMLDivElement>(null);
  const shown = useRef(step);

  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    content.current?.querySelector<HTMLElement>("h1, h2")?.focus();
  }, [step]);

  return (
    <div className={styles.stage}>
      <div className={clsx(styles.page, working && styles.isWorking)}>
        <div className={styles.hero}>
          <div className={styles.ground} />
          <div className={styles.drawing}>
            <HomeScene moment={moment} />
          </div>
        </div>
        <div className={styles.column}>
          <div ref={content} className={styles.content}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
