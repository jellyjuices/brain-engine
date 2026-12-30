import { useMemo } from "react";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { shownName } from "@/lib/notes/locks.ts";
import { rememberSearch } from "@/lib/notes/recent-searches.ts";
import { typeLook, typeWord } from "@/lib/notes/kinds.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { tagFind } from "@/lib/notes/tag-find.ts";
import { copy } from "@/content/index.ts";
import { HashIcon } from "@/components/icons/phosphor/index.ts";

export interface TagResultsProps {
  q: string;
  notes: StoredNote[];
  hrefOf?: (path: string) => string;
  openPath?: string;
}

export function TagResults({ q, notes, hrefOf = noteHref, openPath }: TagResultsProps) {
  const { notes: foundNotes, lines } = useMemo(() => tagFind(notes, q), [notes, q]);
  const hasNotes = foundNotes.length > 0;
  const hasLines = lines.length > 0;

  if (!hasNotes && !hasLines) {
    return <EmptyState size="sm" title={copy.common.nothingFound} />;
  }

  return (
    <>
      {hasNotes && (
        <>
          <SectionHeader title={copy.notes.notes} count={foundNotes.length} />
          <List>
            {foundNotes.map((x) => (
              <ListRow
                key={x.path}
                {...typeLook(x.type)}
                href={hrefOf(x.path)}
                current={x.path === openPath}
                {...shownName(x)}
                clamp
                end={typeWord(x.type)}
                onClick={() => void rememberSearch(q)}
              />
            ))}
          </List>
        </>
      )}
      {hasLines && (
        <>
          <SectionHeader title={copy.notes.lines} count={lines.length} />
          <List>
            {lines.map((l) => (
              <ListRow
                key={`${l.path}:${l.at}`}
                icon={HashIcon}
                href={hrefOf(l.path)}
                current={l.path === openPath}
                title={l.text}
                sub={l.title}
                clamp
                onClick={() => void rememberSearch(q)}
              />
            ))}
          </List>
        </>
      )}
    </>
  );
}
