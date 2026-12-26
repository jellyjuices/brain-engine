import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { OlderRow } from "./older-row.tsx";
import { pendingText } from "@/lib/sync/pending-text.ts";
import type { PendingAdd } from "@/lib/notes/inbox-view.ts";
import { copy } from "@/content/index.ts";

interface InboxPendingListProps {
  older: number;
  pending: PendingAdd[];
}

export function InboxPendingList({ older, pending }: InboxPendingListProps) {
  const rows = pending.filter((p) => p.item.kind !== "voice-audio");
  if (!older && !rows.length) return null;
  return (
    <List>
      {older > 0 && <OlderRow count={older} />}
      {rows.map(({ item, state }) => (
        <ListRow
          key={item.id}
          title={pendingText(item)}
          sub={state === "waiting" ? copy.common.offlineSyncing : copy.common.syncing}
          busy
        />
      ))}
    </List>
  );
}
