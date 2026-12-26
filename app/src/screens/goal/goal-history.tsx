import { isDay, type GoalView } from "@shared/todos/index.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { historyYears } from "@/lib/notes/goal-tabs.ts";
import { niceDate } from "@/lib/notes/model.ts";
import { plainText } from "@/lib/notes/search.ts";
import { GoalSection } from "./goal-section.tsx";

export function GoalHistory({ goal }: { goal: GoalView }) {
  const years = historyYears(goal);
  if (years.length === 0) return <EmptyState size="sm" title={copy.goals.noTimeline} />;
  return years.map(({ label, entries }) => (
    <GoalSection key={label} title={label}>
      <List variant="plain">
        {entries.map(({ date, text }, place) => (
          <ListRow
            key={`${place} ${date} ${text}`}
            title={plainText(text)}
            end={isDay(date) ? niceDate(date) : undefined}
          />
        ))}
      </List>
    </GoalSection>
  ));
}
