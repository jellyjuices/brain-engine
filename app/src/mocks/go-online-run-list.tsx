import { CheckIcon, WarningIcon } from "@phosphor-icons/react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { ONLINE_WORDS, type RunItem } from "./go-online-data.ts";
import type { MockRun } from "./go-online-run.ts";
import styles from "./pairing-mock.module.css";

function RunRow({ item, at, run }: { item: RunItem; at: number; run: MockRun }) {
  if (at < run.done)
    return <ListRow title={item.title} end={<CheckIcon aria-label={copy.common.done} />} />;
  if (at > run.done || !run.started)
    return <ListRow title={<span className={styles.waiting}>{item.title}</span>} />;
  if (run.failed)
    return (
      <ListRow
        title={item.title}
        sub={`${item.failure} ${ONLINE_WORDS.tryAgainHint}`}
        end={<WarningIcon weight="fill" aria-label={ONLINE_WORDS.failed} />}
      />
    );
  return <ListRow title={item.title} sub={ONLINE_WORDS.working} busy />;
}

export function GoOnlineRunList({
  label,
  items,
  run,
}: {
  label: string;
  items: RunItem[];
  run: MockRun;
}) {
  return (
    <div aria-live="polite">
      <List label={label}>
        {items.map((item, at) => (
          <RunRow key={item.title} item={item} at={at} run={run} />
        ))}
      </List>
    </div>
  );
}
