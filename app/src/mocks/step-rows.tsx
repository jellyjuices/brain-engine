import { CheckIcon, WarningIcon } from "@phosphor-icons/react";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import visually from "@/components/visually-hidden/visually-hidden.module.css";
import type { StepRun } from "./use-step-run.ts";

function StepEnd({ index, run }: { index: number; run: StepRun }) {
  if (index < run.at)
    return (
      <>
        <Icon icon={CheckIcon} />
        <span className={visually.hidden}>Done</span>
      </>
    );
  if (index === run.at && run.failed)
    return (
      <>
        <Icon icon={WarningIcon} />
        <span>Failed</span>
      </>
    );
  return index === run.at && run.running ? <span>Working</span> : <span>Waiting</span>;
}

export function StepRows({
  label,
  steps,
  run,
  reason,
}: {
  label: string;
  steps: string[];
  run: StepRun;
  reason?: string;
}) {
  return (
    <div aria-live="polite">
      <List label={label}>
        {steps.map((step, index) => (
          <ListRow
            key={step}
            title={step}
            sub={index === run.at && run.failed ? reason : undefined}
            end={<StepEnd index={index} run={run} />}
            busy={index === run.at && run.running}
          />
        ))}
      </List>
    </div>
  );
}
