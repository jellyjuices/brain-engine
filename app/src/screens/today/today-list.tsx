import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { List } from "@/components/list/list.tsx";
import { DecisionRow } from "@/components/todo-row/decision-row.tsx";
import { TodoRefRow } from "@/components/todo-row/todo-ref-row.tsx";
import { makeTodo } from "@/lib/notes/todos.ts";
import { GROUPS, type TodayData, type TodayItem } from "@/lib/notes/today.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { copy } from "@/content/index.ts";

function TodayRow({ item, now }: { item: TodayItem; now: string }) {
  const { kind, ...rest } = item;
  if (kind === "decision")
    return <DecisionRow text={item.text} path={item.path} due={item.due} now={now} />;
  return <TodoRefRow todo={makeTodo({ ...rest, kind })} />;
}

export function TodayList({ data }: { data: TodayData }) {
  if (!data.items.length) return <EmptyState title={copy.today.nothingToday} />;
  return (
    <div>
      {GROUPS.map((g) => {
        const items = data.items.filter((i) => i.group === g.id);
        if (!items.length) return null;
        return (
          <section key={g.id} aria-label={g.label}>
            <SectionHeader title={g.label} tone={g.id === "overdue" ? "late" : "default"} />
            <List>
              {items.map((i) => (
                <TodayRow key={i.ref} item={i} now={data.date} />
              ))}
            </List>
          </section>
        );
      })}
    </div>
  );
}
