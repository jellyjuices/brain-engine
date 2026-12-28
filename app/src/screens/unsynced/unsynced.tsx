import { PageHeader } from "@/components/page-header/page-header.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { openRefused } from "@/lib/flows/save/refused-flow.ts";
import { useRefusedItems } from "@/hooks/use-outbox-items.ts";
import { back } from "@/lib/platform/router.ts";
import { refusedLine } from "@/lib/sync/refused-text.ts";
import { copy } from "@/content/index.ts";

export function UnsyncedScreen() {
  const items = useRefusedItems();
  return (
    <>
      <PageHeader
        title={copy.sync.couldNotSyncTitle}
        sub={copy.sync.couldNotSyncHint}
        onBack={() => back()}
        wrap
      />
      {items.length === 0 ? (
        <EmptyState title={copy.sync.allSynced} />
      ) : (
        <List>
          {items.map((item) => {
            const { title, sub } = refusedLine(item);
            return (
              <ListRow
                key={item.id}
                title={title}
                sub={sub}
                chevron
                onClick={() => void openRefused(item)}
              />
            );
          })}
        </List>
      )}
    </>
  );
}
