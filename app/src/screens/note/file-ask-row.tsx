import type { Group } from "@shared/groups/index.ts";
import styles from "./note.module.css";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { retryFound, retryNoteJob, stopFound, stopNoteJob } from "@/lib/flows/inbox/found-flow.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import type { AskRow } from "@/lib/notes/ask-state.ts";
import { checkHref, sectionCounts } from "@/lib/notes/found-rows.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { copy } from "@/content/index.ts";

const look = kindLook("resource");

function foundWords(group: Group): string {
  const counts = sectionCounts(group.items ?? []);
  if (!counts.length) return copy.found.ready;
  return group.kind === "enrich" ? copy.found.forResource(counts) : copy.found.summary(counts);
}

function actionsOf({ group, job }: AskRow) {
  if (group) return { retry: () => retryFound(group), stop: () => stopFound(group) };
  if (job) return { retry: () => retryNoteJob(job), stop: () => stopNoteJob(job) };
  return undefined;
}

export function FileAskRow({ row, reading }: { row: AskRow; reading: string }) {
  const { run, doing } = useGuarded();
  const group = row.group;
  const actions = actionsOf(row);
  if (row.state === "ready" && group)
    return (
      <List>
        <ListRow
          {...look}
          title={foundWords(group)}
          mark={copy.found.ready}
          href={checkHref(group.id)}
        />
      </List>
    );
  if (row.state === "failed" && actions)
    return (
      <List>
        <ListRow {...look} title={copy.found.failed} onClick={() => void run(actions.retry)} />
      </List>
    );
  if (row.state === "waits")
    return (
      <List>
        <ListRow {...look} title={copy.found.waits} />
      </List>
    );
  return (
    <>
      <List>
        <ListRow {...look} title={reading} busy />
      </List>
      {actions && (
        <div className={styles.addHere}>
          <Button
            variant="outlined"
            block
            busy={doing !== null}
            onClick={() => void run(actions.stop)}
          >
            {copy.found.stop}
          </Button>
        </div>
      )}
    </>
  );
}
