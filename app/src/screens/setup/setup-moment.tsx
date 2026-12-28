import type { ReactNode } from "react";
import { Button } from "@/components/button/button.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { copy } from "@/content/index.ts";
import styles from "./setup-moment.module.css";

export interface SetupMomentProps {
  title: string;
  text?: string;
  children?: ReactNode;
  later?: string;
  skipLabel?: string;
  onSkip?: () => void;
  nextLabel?: string;
  onNext?: () => void;
}

export function SetupMoment(props: SetupMomentProps) {
  const { title, text, children, later, onSkip, onNext } = props;
  const { skipLabel = copy.setup.skip, nextLabel = copy.setup.next } = props;
  return (
    <div className={styles.moment}>
      <div className={styles.words}>
        <div className={styles.lead}>
          <h1 tabIndex={-1} className={styles.title}>
            {title}
          </h1>
          {text && <p className={styles.text}>{text}</p>}
        </div>
        {children}
      </div>
      <footer className={styles.foot}>
        <SheetActions inline>
          {onSkip && (
            <Button size="lg" variant="outlined" onClick={onSkip}>
              {skipLabel}
            </Button>
          )}
          {onNext && (
            <Button size="lg" onClick={onNext}>
              {nextLabel}
            </Button>
          )}
        </SheetActions>
        {later && <p className={styles.later}>{later}</p>}
      </footer>
    </div>
  );
}
