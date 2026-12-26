import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import type { Property } from "@/lib/notes/properties.ts";
import styles from "./property-list.module.css";

export interface PropertyListProps<Id extends string> {
  properties: Property<Id>[];
  onOpen: (id: Id) => void;
}

export function PropertyList<Id extends string>({ properties, onOpen }: PropertyListProps<Id>) {
  if (properties.length === 0) return null;
  return (
    <section className={styles.propertyList}>
      <SectionHeader size="sm" title={copy.notes.properties} />
      <List variant="tiles" label={copy.notes.properties}>
        {properties.map(({ id, icon, label, value }) => (
          <ListRow
            key={id}
            size="sm"
            clamp
            icon={icon}
            title={value}
            sub={label}
            onClick={() => onOpen(id)}
          />
        ))}
      </List>
    </section>
  );
}
