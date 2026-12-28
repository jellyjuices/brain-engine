import { CheckIcon } from "@phosphor-icons/react";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import visually from "@/components/visually-hidden/visually-hidden.module.css";
import { RUNNER_QUESTION, RUNNERS } from "./runner-data.ts";
import type { RunnerState } from "./use-runner.ts";

export function RunnerChoice({ state }: { state: RunnerState }) {
  return (
    <List label={RUNNER_QUESTION}>
      {RUNNERS.map(({ id, title, sub }) => (
        <ListRow
          key={id}
          title={title}
          sub={sub}
          end={
            state.runner === id && (
              <>
                <Icon icon={CheckIcon} />
                <span className={visually.hidden}>Picked</span>
              </>
            )
          }
          onClick={() => state.setRunner(id)}
        />
      ))}
    </List>
  );
}
