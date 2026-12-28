import { useEffect } from "react";
import { SyncStatus } from "@/components/sync-status/sync-status.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useNotesState } from "@/hooks/use-notes-state.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { NotesEmptyState } from "@/components/empty-state/notes-empty-state.tsx";
import { useInbox } from "@/hooks/use-inbox.ts";
import { usePoll } from "@/hooks/use-poll.ts";
import { useServerGuesses } from "@/hooks/use-server-guesses.ts";
import { READ_POLL_MS } from "@/lib/notes/found-rows.ts";
import { back } from "@/lib/platform/router.ts";
import { loadGroups } from "@/lib/sync/groups.ts";
import { syncNow } from "@/lib/sync/sync.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { byAddedDay } from "@/lib/notes/inbox-days.ts";
import { DesktopSplit } from "@/shell/split/desktop-split.tsx";
import { InboxDayList } from "./inbox-day-list.tsx";
import { InboxPendingList } from "./inbox-pending-list.tsx";
import { SortItem } from "./sort-item.tsx";
import { useOpenCapture } from "./use-open-capture.ts";
import { copy } from "@/content/index.ts";

export function InboxScreen() {
  const { notes, state, retry } = useNotesState();
  useEffect(() => {
    void syncNow({ full: true });
  }, []);
  const { pending, rows, older } = useInbox();
  const serverGuesses = useServerGuesses();
  usePoll(
    loadGroups,
    READ_POLL_MS,
    rows.some((r) => r.kind === "found" && r.found.state === "reading"),
  );
  const days = byAddedDay(rows, todayIso());
  const captures = days.flatMap((d) =>
    d.rows.flatMap((row) => (row.kind === "capture" ? [row.note] : [])),
  );
  const { open, picked, wide, openNext, rowProps } = useOpenCapture(captures);
  const isShown = state === "ready" || pending.length > 0;
  const isEmpty = !!notes && !rows.length && !older;
  const isSorted = isEmpty && pending.every(({ item }) => item.kind === "voice-audio");

  const list = (
    <>
      <PageHeader title={copy.nav.inbox} onBack={() => back()} />
      <SyncStatus />
      {!isShown ? (
        <NotesEmptyState state={state} onRetry={retry} />
      ) : isEmpty && !pending.length ? null : (
        <>
          <InboxPendingList older={older} pending={pending} />
          {days.map((d) => (
            <InboxDayList
              key={d.day}
              label={d.label}
              rows={d.rows}
              notes={notes ?? []}
              guesses={serverGuesses}
              {...rowProps}
            />
          ))}
        </>
      )}
    </>
  );

  return (
    <DesktopSplit
      title={copy.nav.inbox}
      list={list}
      empty={wide && isShown && isSorted && <EmptyState title={copy.inbox.empty} />}
      item={
        open && (
          <SortItem note={open} captures={captures} guesses={serverGuesses} onNext={openNext} />
        )
      }
      itemKey={open?.path ?? ""}
      itemLabel={copy.inbox.sortTitle}
      picked={picked}
    />
  );
}
