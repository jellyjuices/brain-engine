import { ListRow } from "@/components/list/list-row.tsx";
import { TimelineEntry } from "@/components/timeline-entry/timeline-entry.tsx";
import { TodoRow } from "@/components/todo-row/todo-row.tsx";
import { kindLook } from "@/lib/notes/kinds.ts";
import { foundCopy } from "./found-check-copy.ts";
import type { FoundItem as Item, FoundSource } from "./found-check-data.ts";

export function FoundItem({
  item,
  source,
  onMove,
}: {
  item: Item;
  source: FoundSource;
  onMove: () => void;
}) {
  if (item.kind === "todo")
    return (
      <TodoRow
        title={item.text}
        tag={item.subject}
        areas={item.areas}
        when={item.when}
        check={item.check}
        onOpen={onMove}
      />
    );
  if (item.kind === "goal_idea")
    return <ListRow {...kindLook("goal")} title={item.text} sub={foundCopy.goals} />;
  return (
    <TimelineEntry
      date={source.date}
      dateLabel={source.dateLabel}
      kind={foundCopy.noteKind}
      text={item.text}
      about={item.subject}
      areas={item.areas}
      quote={item.feeling}
      onOpen={onMove}
    />
  );
}
