import styles from "./wizard-step.module.css";
import { useEffect, useId, useRef, type FormEvent, type ReactNode } from "react";
import type { ButtonBrand } from "../button/button.tsx";
import { SyncStatus } from "../sync-status/sync-status.tsx";
import { WizardStepFoot } from "./wizard-step-foot.tsx";
import { WizardStepTop } from "./wizard-step-top.tsx";

export type WizardStepProps = {
  title: string;
  step: number;
  count: number;
  stepLabel: string;
  question: string;
  hint?: string;
  action?: ReactNode;
  children?: ReactNode;
  nested?: boolean;
  backLabel: string;
  nextLabel?: string;
  skipLabel?: string;
  nextDisabled?: boolean;
  nextBusy?: boolean;
  nextBusyLabel?: string;
  nextBrand?: ButtonBrand;
  onBack?: () => void;
  onNext?: () => void;
  onSkip?: () => void;
  onClose?: () => void;
};

export const WizardStep = (props: WizardStepProps) => {
  const { step, question, hint, children, nextDisabled, nextBusy, onNext } = props;
  const headingId = useId();
  const hintId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const mounted = useRef(false);

  useEffect(() => {
    if (mounted.current) heading.current?.focus();
    mounted.current = true;
  }, [step]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!nextDisabled && !nextBusy) onNext?.();
  };

  return (
    <form
      className={styles.wizardStep}
      aria-labelledby={headingId}
      aria-describedby={hint ? hintId : undefined}
      onSubmit={submit}
    >
      <WizardStepTop {...props} />
      <SyncStatus writes />
      <h2 id={headingId} ref={heading} tabIndex={-1} className={styles.questionText}>
        {question}
      </h2>
      {hint && (
        <p id={hintId} className={styles.hintText}>
          {hint}
        </p>
      )}
      <div className={styles.body}>{children}</div>
      <WizardStepFoot {...props} />
    </form>
  );
};
