import clsx from "clsx";
import { ArrowLeftIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "../button/button.tsx";
import type { WizardStepProps } from "./wizard-step.tsx";
import styles from "./wizard-step.module.css";

export function WizardStepFoot(props: WizardStepProps) {
  const { nested, backLabel, nextLabel, skipLabel, onBack, onNext, onSkip } = props;
  const skipAbove = !nested && !!onNext && !!onSkip && !!skipLabel;
  return (
    <footer
      className={clsx(styles.foot, nested && styles.isInline)}
      data-skip-above={skipAbove || undefined}
    >
      {onSkip && skipLabel && (
        <Button
          variant={nested ? "outlined" : "ghost"}
          size={nested ? "lg" : "md"}
          className={clsx(styles.skip, !onNext && styles.isAlone)}
          onClick={onSkip}
        >
          {skipLabel}
        </Button>
      )}
      <div className={styles.nav}>
        {onBack && (
          <Button variant="secondary" size="lg" icon={ArrowLeftIcon} onClick={onBack}>
            {backLabel}
          </Button>
        )}
        {onNext && (
          <Button
            type="submit"
            size="lg"
            block
            brand={props.nextBrand}
            disabled={props.nextDisabled}
            busy={props.nextBusy}
            busyLabel={props.nextBusyLabel}
          >
            {nextLabel}
          </Button>
        )}
      </div>
    </footer>
  );
}
