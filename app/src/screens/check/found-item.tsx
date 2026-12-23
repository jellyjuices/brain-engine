import { ListRow } from "@/components/list/list-row.tsx";
import { TimelineEntry } from "@/components/timeline-entry/timeline-entry.tsx";
import { TodoRow } from "@/components/todo-row/todo-row.tsx";
import { whenOfWord, type CheckItem } from "@/lib/notes/found-check.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { niceDate, todayIso } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";

export function FoundItem({ item, onMove }: { item: CheckItem; onMove: () => void }) {
  const today = todayIso();
  const place = item.fresh && item.place ? copy.found.newSubject(item.place) : item.place;
  if (item.kind === "goal_idea")
    return <ListRow {...kindLook("goal")} title={item.text} sub={copy.found.goals} />;
  if (item.kind === "todo")
    return (
      <TodoRow
        title={item.text}
        tag={place}
        tagIcon={item.tag.look.icon}
        tagTint={item.tag.tint}
        when={whenOfWord(item.when, today)}
        check={item.check || !!item.repeat}
        checkLabel={item.repeat ? copy.found.repeat(item.repeat) : copy.found.unsure}
        onOpen={onMove}
        {...(item.goal && { goal: item.goal, markLabels: { goal: copy.found.goal } })}
      />
    );
  if (item.kind === "question")
    return (
      <TimelineEntry
        date={today}
        dateLabel={niceDate(today)}
        kind={copy.found.questionKind}
        text={item.text}
        about={place}
        aboutIcon={item.tag.look.icon}
        aboutTint={item.tag.tint}
        quote={false}
        before={item.repeat && copy.found.repeat(item.repeat)}
        onOpen={onMove}
      />
    );
  return (
    <TimelineEntry
      date={today}
      dateLabel={niceDate(today)}
      kind={copy.found.noteKind}
      text={item.text}
      about={place}
      aboutIcon={item.tag.look.icon}
      aboutTint={item.tag.tint}
      quote={item.kind === "note"}
      before={item.repeat && copy.found.repeat(item.repeat)}
      onOpen={onMove}
    />
  );
}
