import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { EDITOR_WORDS, type EditorLayout, type FieldId } from "./editor-data.ts";
import type { FieldView } from "./editor-fields.ts";

const LOOKS = {
  rows: { list: "outlined", row: { chevron: true } },
  tiles: { list: "tiles", row: { size: "sm", clamp: true } },
} as const;

export function EditorProperties({
  fields,
  layout,
  onOpen,
}: {
  fields: FieldView[];
  layout: EditorLayout;
  onOpen: (id: FieldId) => void;
}) {
  const look = LOOKS[layout];
  return (
    <section>
      <SectionHeader size="sm" title={EDITOR_WORDS.properties} />
      <List variant={look.list} label={EDITOR_WORDS.properties}>
        {fields.map(({ id, icon, label, value }) => (
          <ListRow
            key={id}
            {...look.row}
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
