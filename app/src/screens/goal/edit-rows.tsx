import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import styles from "./edit-rows.module.css";

export interface EditRowsProps {
  title: string;
  rows: { title: string; sub?: string }[];
  onEdit: (place: number) => void;
}

export function EditRows({ title, rows, onEdit }: EditRowsProps) {
  if (rows.length === 0) return null;
  return (
    <section className={styles.editRows} aria-label={title}>
      <SectionHeader size="sm" title={title} count={rows.length} />
      <List label={title}>
        {rows.map((row, place) => (
          <ListRow
            key={`${place} ${row.title}`}
            size="sm"
            title={row.title}
            sub={row.sub}
            label={copy.notes.editName(row.title)}
            onClick={() => onEdit(place)}
          />
        ))}
      </List>
    </section>
  );
}
