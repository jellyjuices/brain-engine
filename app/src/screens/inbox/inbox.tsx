import { useEffect } from "react";
import { SyncStatus } from "@/components/sync-status/sync-status.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useNotesState } from "@/hooks/use-notes-state.ts";
import { NotesEmptyState } from "@/components/empty-state/notes-empty-state.tsx";
import { useFoundRows } from "@/hooks/use-found-rows.ts";
import { usePoll } from "@/hooks/use-poll.ts";
import { useServerGuesses } from "@/hooks/use-server-guesses.ts";
import { useSendingAdds } from "@/hooks/use-sending-adds.ts";
import { useSyncState } from "@/hooks/use-sync-state.ts";
import { inboxRows, READ_POLL_MS } from "@/lib/notes/found-rows.ts";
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
  const found = useFoundRows(notes);
  const serverGuesses = useServerGuesses();
  usePoll(
    loadGroups,
    READ_POLL_MS,
    found.rows.some((r) => r.state === "reading"),
  );
  const rows = notes ? inboxRows(notes, found.rows) : [];
  const older = found.older;
  const sending = useSendingAdds(notes);
  const offline = useSyncState().offline;
  const sendingCount = sending.waiting.length + sending.landed.length;
  const days = byAddedDay(rows, todayIso());
  return (
    <>
      <PageHeader title={copy.nav.inbox} onBack={() => back()} />
      <SyncStatus />
      {state !== "ready" && !sendingCount ? (
        <NotesEmptyState state={state} onRetry={retry} />
      ) : notes && !rows.length && !sendingCount && !older ? null : (
        <>
          <InboxPendingList
            older={older}
            waiting={sending.waiting}
            landed={sending.landed}
            offline={offline}
          />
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
