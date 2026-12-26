import { useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/button/button.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { ONBOARDING_WORDS as WORDS } from "./onboarding-words.ts";
import styles from "./onboarding-moment.module.css";

export interface OnboardingMomentProps {
  title: string;
  text?: string;
  children?: ReactNode;
  later?: string;
  skipLabel?: string;
  onSkip?: () => void;
  nextLabel?: string;
  onNext?: () => void;
}

export function OnboardingMoment(props: OnboardingMomentProps) {
  const { title, text, children, later, onSkip, onNext } = props;
  const { skipLabel = WORDS.skip, nextLabel = WORDS.next } = props;
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => heading.current?.focus({ preventScroll: true }), [title]);

  return (
    <div className={styles.moment}>
      <div key={title} className={styles.words}>
        <div className={styles.lead}>
          <h1 ref={heading} tabIndex={-1} className={styles.title}>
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
