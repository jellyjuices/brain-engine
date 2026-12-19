import { useState } from "react";
import { NotesEmptyState } from "@/components/empty-state/notes-empty-state.tsx";
import { useNotesState } from "@/hooks/use-notes-state.ts";
import { Button } from "@/components/button/button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import { SyncStatus } from "@/components/sync-status/sync-status.tsx";
import { longDate } from "@/lib/notes/model.ts";
import { isTodoView, type TodoView } from "@shared/todos/index.ts";
import { TODO_VIEW_TABS } from "@/lib/notes/todo-views.ts";
import { SETTINGS } from "@/shell/places.ts";
import { PlaceLink } from "@/shell/place-link/place-link.tsx";
import { InboxBanner } from "@/shell/inbox-banner/inbox-banner.tsx";
import { RefusedBanner } from "@/shell/inbox-banner/refused-banner.tsx";
import { useShellLayout } from "@/shell/use-shell-layout.ts";
import { TodosList } from "./todos-list.tsx";
import { useTodoView } from "./use-todo-view.ts";
import { useTodoPages } from "./use-todo-pages.ts";
import { TodoPages } from "./todos-pages.tsx";
import styles from "./todos.module.css";
import { copy } from "@/content/index.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { localView } from "@/lib/notes/todo-views.ts";

const EMPTY: Record<TodoView, string> = {
  today: copy.todos.emptyToday,
  soon: copy.todos.emptySoon,
  "no-date": copy.todos.emptyNoDate,
  "on-hold": copy.todos.emptyOnHold,
  "by-goal": copy.todos.emptyByGoal,
  all: copy.todos.emptyAll,
};

const TABS = TODO_VIEW_TABS.map((v) => ({ value: v.id, label: v.label }));
const VIEWS = TODO_VIEW_TABS.map((v) => v.id);

export function TodosScreen() {
  const [view, setView] = useState<TodoView>("today");
  const pages = useTodoPages(VIEWS, view, setView);
  const { now, items, noDate } = useTodoView(view);
  const { state, retry } = useNotesState();
  const shown = items ? state : "loading";
  const wide = useShellLayout() === "wide";
  const notes = useNotes();

  return (
    <div className={styles.swipeArea} {...pages.swipe}>
      <PageHeader
        title={copy.todos.title}
        kicker={longDate(now)}
        action={wide ? undefined : <PlaceLink place={SETTINGS} variant="icon" />}
      >
        <ViewTabs
          views={TABS}
          value={view}
          onValueChange={(next) => isTodoView(next) && setView(next)}
          label={copy.todos.views}
        />
      </PageHeader>
      <RefusedBanner />
      <InboxBanner />
      <SyncStatus />
      <TodoPages
        views={VIEWS}
        view={view}
        offset={pages.offset}
        leaving={pages.leaving}
        peek={pages.peek}
        onSettled={pages.settled}
        render={(v, current) => {
          if (current) {
            if (items && shown === "ready") {
              return <TodosList view={view} items={items} now={now} empty={EMPTY[view]} />;
            }
            return <NotesEmptyState state={shown} onRetry={retry} />;
          }
          if (!notes) return null;
          return (
            <>
              <TodosList view={v} items={localView(notes, v, now)} now={now} empty={EMPTY[v]} />
              {v === "today" && (
                <div className={styles.more}>
                  <Button variant="ghost" size="sm" onClick={() => setView("no-date")}>
                    {copy.todos.moreNoDate(localView(notes, "no-date", now).length)}
                  </Button>
                </div>
              )}
            </>
          );
        }}
      />
    </div>
  );
}
