import { CheckIcon, CircleNotchIcon } from "@phosphor-icons/react";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import visually from "@/components/visually-hidden/visually-hidden.module.css";
import { copy } from "@/content/index.ts";
import { NEW_VERSION, RESTART_STEP } from "./update-data.ts";
import styles from "./update-mock.module.css";
import { UPDATE_WORDS as W } from "./update-words.ts";

function StepMark({ working }: { working: boolean }) {
  if (working)
    return (
      <span className={styles.working}>
        <Icon icon={CircleNotchIcon} />
      </span>
    );
  return (
    <>
      <span className={visually.hidden}>{copy.common.done}</span>
      <Icon icon={CheckIcon} />
    </>
  );
}

export function UpdateSteps({ step, slow }: { step: number; slow: boolean }) {
  const restartHint = slow ? W.restartSlow : W.restartHint;
  return (
    <List label={W.updating(NEW_VERSION)}>
      <ListRow title={W.updating(NEW_VERSION)} sub={W.updatingHint} />
      {W.steps.map((title, i) => (
        <ListRow
          key={title}
          title={i > step ? <span className={styles.waiting}>{title}</span> : title}
          sub={i === step && step === RESTART_STEP ? restartHint : undefined}
          end={i > step ? undefined : <StepMark working={i === step} />}
        />
      ))}
    </List>
  );
}
