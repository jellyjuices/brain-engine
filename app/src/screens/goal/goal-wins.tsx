import type { GoalView } from "@shared/todos/index.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { TimelineEntry } from "@/components/timeline-entry/timeline-entry.tsx";
import { copy } from "@/content/index.ts";
import { niceDate, noteHref } from "@/lib/notes/model.ts";
import { plainText } from "@/lib/notes/search.ts";
import { go } from "@/lib/platform/router.ts";
import { GoalSection } from "./goal-section.tsx";

export function GoalWins({ goal }: { goal: GoalView }) {
  if (goal.wins.length === 0) return <EmptyState size="sm" title={copy.goals.noHistory} />;
  return (
    <GoalSection title={copy.goals.wins} count={goal.wins.length}>
      <List variant="plain">
        {goal.wins.map((win) => (
          <TimelineEntry
            key={`${win.path}::${win.text}`}
            date={win.date ?? ""}
            dateLabel={win.date ? niceDate(win.date) : ""}
            kind={copy.goals.win}
            text={plainText(win.text)}
            onOpen={win.path === goal.path ? undefined : () => go(noteHref(win.path))}
          />
        ))}
      </List>
    </GoalSection>
  );
}
