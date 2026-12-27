import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { useOutboxItems } from "@/hooks/use-outbox-items.ts";
import { flush } from "@/lib/sync/outbox.ts";
import { pendingText } from "@/lib/sync/pending-text.ts";
import styles from "./settings.module.css";
import type { SettingsState } from "./use-settings.ts";

export function UnsentPage({ settings }: { settings: SettingsState }) {
  const items = useOutboxItems();
  const notes = useNotes() ?? [];
  const [sending, setSending] = useState(false);

  async function send() {
    setSending(true);
    const { sent, dropped, left } = await flush();
    setSending(false);
    if (left === 0) toast(copy.sync.allSynced);
    else if (!sent.length && !dropped.length) toast(copy.settings.stillAway, { tone: "error" });
  }

  if (!items.length) return <EmptyState title={copy.sync.allSynced} />;
  return (
    <>
      <List label={copy.common.syncing}>
        {items.map((item) => (
          <ListRow
            key={item.id}
            title={<span className={styles.pendingRow}>{pendingText(item, notes)}</span>}
          />
        ))}
      </List>
      {!settings.away && (
        <Button block busy={sending} onClick={() => void send()}>
          {copy.settings.syncNow}
        </Button>
      )}
    </>
  );
}
