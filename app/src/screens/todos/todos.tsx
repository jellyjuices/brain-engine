import clsx from "clsx";
import { NotesEmptyState } from "@/components/empty-state/notes-empty-state.tsx";
import { useNotesState } from "@/hooks/use-notes-state.ts";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import { SyncStatus } from "@/components/sync-status/sync-status.tsx";
import { longDate } from "@/lib/notes/model.ts";
import { isTodoView, type TodoView } from "@shared/todos/index.ts";
import { localView, TODO_VIEW_TABS, type ViewTodo } from "@/lib/notes/todo-views.ts";
import { todoTitle } from "@/lib/notes/todo-title.ts";
import { SETTINGS } from "@/shell/places.ts";
import { PlaceLink } from "@/shell/place-link/place-link.tsx";
import { InboxBanner } from "@/shell/inbox-banner/inbox-banner.tsx";
import { RefusedBanner } from "@/shell/inbox-banner/refused-banner.tsx";
import { DesktopSplit } from "@/shell/split/desktop-split.tsx";
import { useShellLayout } from "@/shell/use-shell-layout.ts";
import { MoreNoDate } from "./more-no-date.tsx";
import { OpenRow } from "./open-row.tsx";
import { TodosList } from "./todos-list.tsx";
import { useOpenTodo } from "./use-open-todo.ts";
import { useTodoPlace } from "./use-todo-place.ts";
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
const NO_ROWS: ViewTodo[] = [];
const NOT_OPENED = { isAlone: false, rowProps: {} };

export function TodosScreen() {
  const { wanted, view, show } = useTodoPlace();
  const { now, items, noDate } = useTodoView(view);
  const { notes, state, retry } = useNotesState();
  const shown = items ? state : "loading";
  const wide = useShellLayout() === "wide";
  const rows = shown === "ready" && items ? items : NO_ROWS;
  const opened = useOpenTodo(rows, view, wanted, now);
  const { open, picked } = opened;

  function countNoDate(page: TodoView, current: boolean) {
    if (page !== "today") return 0;
    if (current) return noDate;
    return notes ? localView(notes, "no-date", now).length : 0;
  }

  function renderPage(page: TodoView, current: boolean) {
    if (!current && !notes) return null;
    const listed = current || !notes ? items : localView(notes, page, now);
    const { isAlone, rowProps } = current ? opened : NOT_OPENED;
    return (
      <div className={clsx(styles.body, isAlone && styles.isAlone)}>
        {listed && shown === "ready" ? (
          <TodosList view={page} items={listed} now={now} empty={EMPTY[page]} {...rowProps} />
        ) : (
          <NotesEmptyState state={shown} onRetry={retry} />
        )}
        <MoreNoDate count={countNoDate(page, current)} onOpen={() => show("no-date")} />
      </div>
    );
  }

  const list = (
    <TodoPages views={VIEWS} view={view} onViewChange={show} render={renderPage}>
      <PageHeader
        title={copy.todos.title}
        kicker={longDate(now)}
        action={wide ? undefined : <PlaceLink place={SETTINGS} variant="icon" />}
      >
        <ViewTabs
          views={TABS}
          value={view}
          onValueChange={(next) => isTodoView(next) && show(next)}
          label={copy.todos.views}
        />
      </PageHeader>
      <RefusedBanner />
      <InboxBanner />
      <SyncStatus />
    </TodoPages>
  );

  return (
    <DesktopSplit
      title={copy.todos.title}
      list={list}
      item={open && <OpenRow key={open.ref} todo={open} now={now} picked={picked} />}
      itemKey={open?.ref ?? ""}
      itemLabel={todoTitle(open?.text ?? "")}
      picked={picked}
    />
  );
}
