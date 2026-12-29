import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { typeLook, typeWord } from "@/lib/notes/kinds.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { backlinksOf } from "@/lib/notes/subject-card.ts";
import { copy } from "@/content/index.ts";

interface NoteLinkedFromProps {
  notes: StoredNote[];
  path: string;
  skip: Set<string>;
}

export function NoteLinkedFrom({ notes, path, skip }: NoteLinkedFromProps) {
  const links = backlinksOf(notes, path).filter((l) => !skip.has(l.path));
  if (!links.length) return null;
  return (
    <section>
      <SectionHeader title={copy.notes.linkedFrom} />
      <List>
        {links.map((l) => (
          <ListRow
            key={l.path}
            {...typeLook(l.type)}
            href={noteHref(l.path)}
            title={l.title}
            locked={l.locked}
            end={typeWord(l.type)}
          />
        ))}
      </List>
    </section>
  );
}
