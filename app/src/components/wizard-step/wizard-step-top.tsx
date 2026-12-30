import { ArrowLeftIcon } from "@/components/icons/phosphor/index.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { PageHeader } from "../page-header/page-header.tsx";
import { ProgressBar } from "../progress-bar/progress-bar.tsx";
import type { WizardStepProps } from "./wizard-step.tsx";
import styles from "./wizard-step.module.css";

export function WizardStepTop(props: WizardStepProps) {
  const { nested, title, step, count, stepLabel, action, backLabel, onClose } = props;
  const progress = count > 1 && (
    <p className={styles.countText} aria-live="polite">
      {stepLabel}
    </p>
  );
  if (nested)
    return (
      (onClose || progress) && (
        <div className={styles.nestedTop}>
          {onClose && <IconButton icon={ArrowLeftIcon} label={backLabel} onClick={onClose} />}
          {progress}
        </div>
      )
    );
  return (
    <>
      <PageHeader
        title={title}
        onBack={onClose}
        backLabel={backLabel}
        action={progress || action}
      />
      {count > 1 && <ProgressBar label={stepLabel} done={step + 1} total={count} />}
    </>
  );
}
