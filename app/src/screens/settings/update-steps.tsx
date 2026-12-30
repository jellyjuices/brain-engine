import { CheckIcon, CircleNotchIcon } from "@/components/icons/phosphor/index.ts";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import visually from "@/components/visually-hidden/visually-hidden.module.css";
import { copy } from "@/content/index.ts";
import { UPDATE_STEPS, type UpdateStep } from "@/lib/sync/update-api.ts";
import styles from "./settings.module.css";

function StepMark({ working }: { working: boolean }) {
  if (working)
    return (
      <>
        <span className={visually.hidden}>{copy.settings.updateStepNow}</span>
        <span className={styles.working}>
          <Icon icon={CircleNotchIcon} />
        </span>
      </>
    );
  return (
    <>
      <span className={visually.hidden}>{copy.common.done}</span>
      <Icon icon={CheckIcon} />
    </>
  );
}

export interface UpdateStepsProps {
  to: string;
  step: UpdateStep;
  slow: boolean;
}

export function UpdateSteps({ to, step, slow }: UpdateStepsProps) {
  const now = UPDATE_STEPS.indexOf(step);
  const restartHint = slow ? copy.settings.restartSlow : copy.settings.restartHint;
  return (
    <List label={copy.settings.updating(to)}>
      <ListRow title={copy.settings.updating(to)} sub={copy.settings.updatingHint} />
      {UPDATE_STEPS.map((name, i) => {
        const title = copy.settings.updateSteps[name];
        return (
          <ListRow
            key={name}
            title={i > now ? <span className={styles.waiting}>{title}</span> : title}
            sub={i === now && name === "restart" ? restartHint : undefined}
            end={i > now ? undefined : <StepMark working={i === now} />}
          />
        );
      })}
    </List>
  );
}
