import { ClockCounterClockwiseIcon } from "@phosphor-icons/react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { timelineHref } from "@/lib/notes/model.ts";

export function TimelineLink({ path, title }: { path: string; title: string }) {
  return (
    <List>
      <ListRow
        icon={ClockCounterClockwiseIcon}
        shape="person"
        href={timelineHref(path)}
        title={copy.ask.viewTimeline}
        sub={title}
        chevron
      />
    </List>
  );
}
