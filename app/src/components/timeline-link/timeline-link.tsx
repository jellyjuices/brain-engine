import { ClockCounterClockwiseIcon } from "@/components/icons/phosphor/index.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { useChanges } from "@/hooks/use-changes.ts";
import { timelineHref } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";

export function TimelineLink({ path, sub }: { path: string; sub?: string }) {
  const changes = useChanges(sub ? null : path);
  const after = sub ? 0 : (changes?.after ?? 0);
  const subText = sub ?? (after > 0 ? copy.ask.newCount(after) : undefined);

  return (
    <List>
      <ListRow
        icon={ClockCounterClockwiseIcon}
        shape="person"
        title={copy.ask.openTimeline}
        chevron
        href={timelineHref(path)}
        sub={subText}
      />
    </List>
  );
}
