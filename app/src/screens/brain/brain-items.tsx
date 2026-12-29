import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import type { KindLook } from "@/lib/notes/kinds.ts";
import { OpenCountChip } from "./open-count-chip.tsx";

export interface BrainItemRow {
  title: string;
  sub: string;
  open?: number;
  path?: string;
  locked?: true;
}

interface ItemTarget {
  href?: string;
  onClick?: () => void;
  onLongPress?: () => void;
  current?: boolean;
}

interface ItemListProps<T extends BrainItemRow> {
  items: T[];
  look: KindLook;
  target: (item: T) => ItemTarget;
}

function ItemRows<T extends BrainItemRow>({ items, look, target }: ItemListProps<T>) {
  return (
    <List>
      {items.map((item) => (
        <ListRow
          key={item.path ?? item.title}
          {...look}
          {...target(item)}
          title={item.title}
          locked={item.locked}
          sub={item.sub || undefined}
          end={<OpenCountChip open={item.open ?? 0} />}
          chevron
        />
      ))}
    </List>
  );
}

export function BrainItems<T extends BrainItemRow>(props: ItemListProps<T>) {
  if (!props.items.length) return <EmptyState title={copy.notes.emptyFolder} />;
  return <ItemRows {...props} />;
}

export function DecisionItems<T extends BrainItemRow>({
  decided,
  ...open
}: ItemListProps<T> & { decided: T[] }) {
  return (
    <>
      <BrainItems {...open} />
      {decided.length > 0 && (
        <>
          <SectionHeader title={copy.notes.decided} count={decided.length} />
          <ItemRows {...open} items={decided} />
        </>
      )}
    </>
  );
}
