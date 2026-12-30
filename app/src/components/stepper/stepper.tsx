import {
  CheckIcon,
  ExclamationMarkIcon,
  MinusIcon,
  type Icon as PhosphorIcon,
} from "@/components/icons/phosphor/index.ts";
import clsx from "clsx";
import type { ReactNode } from "react";
import { Icon } from "@/components/icon/icon.tsx";
import visually from "@/components/visually-hidden/visually-hidden.module.css";
import { copy } from "@/content/index.ts";
import styles from "./stepper.module.css";

export type StepState = "waiting" | "busy" | "current" | "done" | "later" | "failed";

export interface StepperStep {
  title: string;
  state: StepState;
  detail?: ReactNode;
}

export interface StepperProps {
  label: string;
  steps: StepperStep[];
  direction?: "column" | "row";
}

const LOOKS: Record<StepState, { look?: string; word: string; icon?: PhosphorIcon }> = {
  waiting: { look: styles.isWaiting, word: copy.states.stepWaiting },
  busy: { look: styles.isBusy, word: copy.states.stepBusy },
  current: { look: styles.isCurrent, word: copy.states.stepCurrent },
  done: { look: styles.isDone, word: copy.common.done, icon: CheckIcon },
  later: { look: styles.isLater, word: copy.states.stepLater, icon: MinusIcon },
  failed: { look: styles.isFailed, word: copy.states.stepFailed, icon: ExclamationMarkIcon },
};

const HERE: StepState[] = ["busy", "current", "failed"];

export function Stepper({ label, steps, direction = "column" }: StepperProps) {
  return (
    <ol
      className={clsx(styles.stepper, direction === "row" && styles.row)}
      aria-label={label}
      aria-live="polite"
    >
      {steps.map(({ title, state, detail }, at) => {
        const { look, word, icon } = LOOKS[state];
        return (
          <li
            key={title}
            className={clsx(styles.step, look)}
            aria-current={HERE.includes(state) ? "step" : undefined}
            aria-atomic="true"
          >
            <span className={styles.rail}>
              <span key={state} className={styles.marker}>
                {icon && <Icon icon={icon} weight="bold" />}
                {(state === "busy" || state === "current") && <span className={styles.core} />}
              </span>
              {at < steps.length - 1 && (
                <span className={styles.track}>
                  <span className={styles.growth} />
                </span>
              )}
            </span>
            <div className={styles.main}>
              <p className={styles.title}>
                {title}
                <span className={visually.hidden}>. {word}</span>
              </p>
              {detail && <div className={styles.detail}>{detail}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
