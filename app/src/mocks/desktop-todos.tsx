import { useState } from "react";
import { isTodoView, type TodoView } from "@shared/todos/index.ts";
import { Button } from "@/components/button/button.tsx";
import { NotesEmptyState } from "@/components/empty-state/notes-empty-state.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SyncStatus } from "@/components/sync-status/sync-status.tsx";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import { copy } from "@/content/index.ts";
import { useNotesState } from "@/hooks/use-notes-state.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { longDate } from "@/lib/notes/model.ts";
import { groupView, TODO_VIEW_TABS, type ViewTodo } from "@/lib/notes/todo-views.ts";
import { back, go, HOME } from "@/lib/platform/router.ts";
import { TodosList } from "@/screens/todos/todos-list.tsx";
import { useTodoView } from "@/screens/todos/use-todo-view.ts";
import { InboxBanner } from "@/shell/inbox-banner/inbox-banner.tsx";
import { RefusedBanner } from "@/shell/inbox-banner/refused-banner.tsx";
import { useDesktopLayout } from "./desktop-layout.ts";
import { DesktopNoteItem } from "./desktop-note-item.tsx";
import { useOpenItem } from "./desktop-open-item.ts";
import { DesktopSplit } from "./desktop-split.tsx";
import { DesktopTodoItem } from "./desktop-todo-item.tsx";

const TABS = TODO_VIEW_TABS.map(({ id, label }) => ({ value: id, label }));

const EMPTY: Record<TodoView, string> = {
  today: copy.todos.emptyToday,
  soon: copy.todos.emptySoon,
  "no-date": copy.todos.emptyNoDate,
  "on-hold": copy.todos.emptyOnHold,
  "by-goal": copy.todos.emptyByGoal,
  all: copy.todos.emptyAll,
};

function refOf(todo: ViewTodo): string {
  return todo.ref;
}

function OpenTodo({ todo, picked }: { todo: ViewTodo; picked: boolean }) {
  const { split } = useDesktopLayout();
  const onBack = split ? undefined : () => back(HOME);
  if (todo.kind === "decision")
    return <DesktopNoteItem key={todo.path} path={todo.path} onBack={onBack} />;
  return <DesktopTodoItem key={todo.ref} todo={todo} picked={picked} onBack={onBack} />;
}

interface TodoRowsProps {
  view: TodoView;
  items: ViewTodo[] | null;
  now: string;
  openRef?: string;
  onOpen: (todo: ViewTodo) => void;
}

function TodoRows({ view, items, now, openRef, onOpen }: TodoRowsProps) {
  const { state, retry } = useNotesState();
  if (!items || state !== "ready")
    return <NotesEmptyState state={items ? state : "loading"} onRetry={retry} />;
  return (
    <TodosList
      view={view}
      items={items}
      now={now}
      empty={EMPTY[view]}
      openRef={openRef}
      onOpen={onOpen}
    />
  );
}

export function DesktopTodos() {
  const { params } = useRoute();
  const { split } = useDesktopLayout();
  const [view, setView] = useState<TodoView>("today");
  const { now, items, noDate } = useTodoView(view);
  const wanted = params.get("open");
  const shown = groupView(view, items ?? [], now).flatMap((group) => group.items);
  const open = useOpenItem(shown, refOf, wanted, view);
  const picked = wanted !== null && (split || open?.ref === wanted);

  function show(next: string) {
    if (!isTodoView(next)) return;
    setView(next);
    if (wanted !== null) go(HOME, true);
  }

  function pick(todo: ViewTodo) {
    go(`${HOME}?${new URLSearchParams({ open: todo.ref })}`, split && picked);
  }

  const list = (
    <>
      <PageHeader title={copy.todos.title} kicker={longDate(now)}>
        <ViewTabs views={TABS} value={view} onValueChange={show} label={copy.todos.views} />
      </PageHeader>
      <RefusedBanner />
      <InboxBanner />
      <SyncStatus />
      <TodoRows
        view={view}
        items={items}
        now={now}
        openRef={picked ? open?.ref : undefined}
        onOpen={pick}
      />
      {view === "today" && noDate > 0 && (
        <Button variant="ghost" size="sm" onClick={() => show("no-date")}>
          {copy.todos.moreNoDate(noDate)}
        </Button>
      )}
    </>
  );

  return (
    <DesktopSplit
      title={copy.todos.title}
      list={list}
      item={open && <OpenTodo todo={open} picked={picked} />}
      itemKey={open?.ref ?? ""}
      itemLabel={copy.todo.words}
      picked={picked}
    />
  );
}
