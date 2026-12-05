import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { OlderRow } from "./older-row.tsx";
import { pendingText } from "@/lib/sync/pending-text.ts";
import { copy } from "@/content/index.ts";
import type { OutboxItem } from "@/lib/sync/outbox.ts";

interface InboxPendingListProps {
  older: number;
  waiting: OutboxItem[];
  landed: OutboxItem[];
  offline: boolean;
}

export function InboxPendingList({ older, waiting, landed, offline }: InboxPendingListProps) {
  if (!older && !waiting.length && !landed.length) return null;
  return (
    <List>
      {older > 0 && <OlderRow count={older} />}
      {waiting.map((item) => (
        <ListRow
          key={item.id}
          title={pendingText(item)}
          sub={offline ? copy.inbox.waiting : copy.inbox.sending}
          busy
        />
      ))}
      {landed.map((item) => (
        <ListRow key={item.id} title={pendingText(item)} />
      ))}
    </List>
  );
}
