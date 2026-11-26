import { useEffect } from "react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { FoundRow } from "@/components/found-row/found-row.tsx";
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
import { pendingText } from "@/lib/sync/pending-text.ts";
import { syncNow } from "@/lib/sync/sync.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { CaptureRow } from "./capture-row.tsx";
import { OlderRow } from "./older-row.tsx";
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
  return (
    <>
      <PageHeader title={copy.nav.inbox} onBack={() => back()} />
      <SyncStatus />
      {state !== "ready" && !sendingCount ? (
        <NotesEmptyState state={state} onRetry={retry} />
      ) : notes && !rows.length && !sendingCount && !older ? (
        <EmptyState title={copy.inbox.empty} />
      ) : (
        <List>
          {older > 0 && <OlderRow count={older} />}
          {sending.waiting.map((item) => (
            <ListRow
              key={item.id}
              title={pendingText(item)}
              sub={offline ? copy.inbox.waiting : copy.inbox.sending}
              busy
            />
          ))}
          {sending.landed.map((item) => (
            <ListRow key={item.id} title={pendingText(item)} />
          ))}
          {rows.map((row) =>
            row.kind === "capture" ? (
              <CaptureRow
                key={row.key}
                note={row.note}
                notes={notes ?? []}
                serverInto={serverGuesses.get(row.note.path)}
              />
            ) : (
              <FoundRow key={row.key} found={row.found} />
            ),
          )}
        </List>
      )}
    </>
  );
}
