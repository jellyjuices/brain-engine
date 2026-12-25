import styles from "./settings.module.css";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useNotes } from "@/hooks/use-notes.ts";
import { useOutboxCount } from "@/hooks/use-outbox-count.ts";
import { useOutboxItems } from "@/hooks/use-outbox-items.ts";
import { useSyncState } from "@/hooks/use-sync-state.ts";
import { HOME } from "@/lib/platform/router.ts";
import { flush } from "@/lib/sync/outbox.ts";
import { pendingText } from "@/lib/sync/pending-text.ts";
import { useShellLayout } from "@/shell/use-shell-layout.ts";
import { CareRow } from "./care-row.tsx";
import { DeviceRow } from "./device-row.tsx";
import { FingerprintRow } from "./fingerprint-row.tsx";
import { HomeServer } from "./home-server.tsx";
import { LockAfterRow } from "./lock-after-row.tsx";
import { useUpdate } from "./use-update.ts";
import { copy } from "@/content/index.ts";

export function SettingsScreen() {
  const waiting = useOutboxCount();
  const { offline } = useSyncState();
  const items = useOutboxItems();
  const notes = useNotes() ?? [];
  const update = useUpdate();
  const wide = useShellLayout() === "wide";
  return (
    <>
      <PageHeader title={copy.settings.title} fallback={wide ? undefined : HOME} />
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
                title={<span className={styles.pendingRow}>{pendingText(item, notes)}</span>}
              />
            ))}
          </>
        )}
      </List>
      <SectionHeader title={copy.settings.homeServer} />
      <div aria-live="polite">
        <HomeServer update={update} />
      </div>
      <SectionHeader title={copy.settings.thisDevice} />
      <List>
        <DeviceRow loaded={update.loaded} />
      </List>
    </>
  );
}
