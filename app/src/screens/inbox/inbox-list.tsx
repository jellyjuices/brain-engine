import { NotesEmptyState } from "@/components/empty-state/notes-empty-state.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SyncStatus } from "@/components/sync-status/sync-status.tsx";
import { copy } from "@/content/index.ts";
import type { InboxDay } from "@/lib/notes/inbox-days.ts";
import type { PendingAdd } from "@/lib/notes/inbox-view.ts";
import { back } from "@/lib/platform/router.ts";
import type { NotesState } from "@/lib/sync/notes-state.ts";
import type { SyncResult } from "@/lib/sync/sync.ts";
import type { CaptureRowProps } from "./capture-row.tsx";
import { InboxDayList } from "./inbox-day-list.tsx";
import { InboxPendingList } from "./inbox-pending-list.tsx";

export interface InboxListProps extends Omit<CaptureRowProps, "note"> {
  state: NotesState;
  isShown: boolean;
  isEmpty: boolean;
  older: number;
  pending: PendingAdd[];
  days: InboxDay[];
  onRetry: () => Promise<SyncResult>;
}

export function InboxList(props: InboxListProps) {
  const { state, isShown, isEmpty, older, pending, days, onRetry, ...capture } = props;
  function body() {
    if (!isShown) return <NotesEmptyState state={state} onRetry={onRetry} />;
    if (isEmpty && !pending.length) return null;
    return (
      <>
        <InboxPendingList older={older} pending={pending} />
        {days.map((d) => (
          <InboxDayList key={d.day} label={d.label} rows={d.rows} {...capture} />
        ))}
      </>
    );
  }
  return (
    <>
      <PageHeader title={copy.nav.inbox} onBack={() => back()} />
      <SyncStatus />
      {body()}
    </>
  );
}
