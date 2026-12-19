import { useState } from "react";
import { NotesEmptyState } from "@/components/empty-state/notes-empty-state.tsx";
import { useNotesState } from "@/hooks/use-notes-state.ts";
import { Button } from "@/components/button/button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import { SyncStatus } from "@/components/sync-status/sync-status.tsx";
import { longDate } from "@/lib/notes/model.ts";
import { isTodoView, type TodoView } from "@shared/todos/index.ts";
import { localView, TODO_VIEW_TABS } from "@/lib/notes/todo-views.ts";
import { SETTINGS } from "@/shell/places.ts";
import { PlaceLink } from "@/shell/place-link/place-link.tsx";
import { InboxBanner } from "@/shell/inbox-banner/inbox-banner.tsx";
import { RefusedBanner } from "@/shell/inbox-banner/refused-banner.tsx";
import { useShellLayout } from "@/shell/use-shell-layout.ts";
import { TodosList } from "./todos-list.tsx";
import { useTodoView } from "./use-todo-view.ts";
import { TodoPages } from "./todos-pages.tsx";
import styles from "./todos.module.css";
import { copy } from "@/content/index.ts";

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
  const { now, items, noDate } = useTodoView(view);
  const { notes, state, retry } = useNotesState();
  const shown = items ? state : "loading";
  const wide = useShellLayout() === "wide";

  function countNoDate(page: TodoView, current: boolean) {
    if (current) return noDate;
    return notes && page === "today" ? localView(notes, "no-date", now).length : 0;
  }

  function renderPage(page: TodoView, current: boolean) {
    if (!current && !notes) return null;
    const listed = current || !notes ? items : localView(notes, page, now);
    const more = countNoDate(page, current);
    return (
      <div className={styles.body}>
        {listed && shown === "ready" ? (
          <TodosList view={page} items={listed} now={now} empty={EMPTY[page]} />
        ) : (
          <NotesEmptyState state={shown} onRetry={retry} />
        )}
        {page === "today" && more > 0 && (
          <div className={styles.more}>
            <Button variant="ghost" size="sm" onClick={() => setView("no-date")}>
              {copy.todos.moreNoDate(more)}
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <TodoPages views={VIEWS} view={view} onViewChange={setView} render={renderPage}>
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
    </TodoPages>
  );
}
