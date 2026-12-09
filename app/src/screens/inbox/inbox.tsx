import { useEffect } from "react";
import { SyncStatus } from "@/components/sync-status/sync-status.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useNotesState } from "@/hooks/use-notes-state.ts";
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
import { InboxDayList } from "./inbox-day-list.tsx";
import { InboxPendingList } from "./inbox-pending-list.tsx";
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
  return (
    <>
      <PageHeader title={copy.nav.inbox} onBack={() => back()} />
      <SyncStatus />
      {state !== "ready" && !pending.length ? (
        <NotesEmptyState state={state} onRetry={retry} />
      ) : notes && !rows.length && !pending.length && !older ? null : (
        <>
          <InboxPendingList older={older} pending={pending} />
          {days.map((d) => (
            <InboxDayList
              key={d.day}
              label={d.label}
              rows={d.rows}
              notes={notes ?? []}
              guesses={serverGuesses}
            />
          ))}
        </>
      )}
    </>
  );
}
