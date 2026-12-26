import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { EDITOR_WORDS, type EditorLayout, type FieldId } from "./editor-data.ts";
import type { FieldView } from "./editor-fields.ts";
import styles from "./editor-mock.module.css";

export function EditorProperties({
  fields,
  onOpen,
}: {
  fields: FieldView[];
  layout?: EditorLayout;
  onOpen: (id: FieldId) => void;
}) {
  return (
    <section className={styles.group}>
      <SectionHeader size="sm" title={EDITOR_WORDS.properties} />
      <List variant="tiles" label={EDITOR_WORDS.properties}>
        {fields.map(({ id, icon, label, value }) => (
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
