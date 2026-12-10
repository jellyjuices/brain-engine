import styles from "./settings.module.css";
import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useOutboxCount } from "@/hooks/use-outbox-count.ts";
import { useOutboxItems } from "@/hooks/use-outbox-items.ts";
import { useSyncState } from "@/hooks/use-sync-state.ts";
import { flush } from "@/lib/sync/outbox.ts";
import { pendingText } from "@/lib/sync/pending-text.ts";
import { CareRow } from "./care-row.tsx";
import { FingerprintRow } from "./fingerprint-row.tsx";
import { LockAfterRow } from "./lock-after-row.tsx";
import { copy } from "@/content/index.ts";

async function updateApp() {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    await reg?.update();
  } catch {}
  location.reload();
}

export function SettingsScreen() {
  const waiting = useOutboxCount();
  const { offline } = useSyncState();
  const items = useOutboxItems();
  const [updating, setUpdating] = useState(false);
  return (
    <>
      <PageHeader title={copy.settings.title} />
      <List>
        <FingerprintRow />
        <LockAfterRow />
        <CareRow />
        {waiting > 0 && (
          <>
            <ListRow
              title={copy.settings.unsent}
              sub={offline ? copy.settings.unsentOffline : copy.settings.unsentHint}
              end={
                <>
                  <span>{waiting}</span>
                  <Button variant="outlined" size="sm" onClick={() => void flush()}>
                    {copy.settings.syncNow}
                  </Button>
                </>
              }
            />
            {items.map((item) => (
              <ListRow
                key={item.id}
                title={<span className={styles.pendingRow}>{pendingText(item)}</span>}
              />
            ))}
          </>
        )}
      </List>
      <SectionHeader title={copy.settings.app} />
      <List>
        <ListRow
          title={copy.settings.version}
          sub={__APP_VERSION__}
          end={
            <Button
              variant="outlined"
              size="sm"
              icon={ArrowClockwiseIcon}
              disabled={updating}
              busy={updating}
              onClick={() => {
                setUpdating(true);
                void updateApp();
              }}
            >
              {copy.settings.update}
            </Button>
          }
        />
      </List>
    </>
  );
}
