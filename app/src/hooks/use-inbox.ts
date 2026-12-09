import { inboxView, type InboxView } from "@/lib/notes/inbox-view.ts";
import { useFoundRows } from "./use-found-rows.ts";
import { useLiveState } from "./use-live-state.ts";
import { useSyncState } from "./use-sync-state.ts";

export function useInbox(): InboxView {
  const live = useLiveState();
  const found = useFoundRows(live.notes);
  const offline = useSyncState().offline;
  return inboxView(live, found.rows, found.older, offline);
}
