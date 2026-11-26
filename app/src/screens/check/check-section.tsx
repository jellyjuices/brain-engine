import { List } from "@/components/list/list.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import type { CheckItem } from "@/lib/notes/found-check.ts";
import { copy } from "@/content/index.ts";
import { FoundItem } from "./found-item.tsx";
import { KeepRow } from "./keep-row.tsx";

export function CheckSection({
  title,
  items,
  onToggle,
  onMove,
}: {
  title: string;
  items: CheckItem[];
  onToggle: (id: string) => void;
  onMove: (id: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <section>
      <SectionHeader title={title} count={items.filter((i) => i.kept).length} as="h3" />
      <List variant="plain">
        {items.map((item) => (
          <KeepRow
            key={item.id}
            label={copy.found.keep(item.text)}
            kept={item.kept}
            onToggle={() => onToggle(item.id)}
          >
            <FoundItem item={item} onMove={() => onMove(item.id)} />
          </KeepRow>
        ))}
      </List>
    </section>
  );
}
