import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { typeLook, typeWord } from "@/lib/notes/kinds.ts";
import { rememberSearch } from "@/lib/notes/recent-searches.ts";
import type { FoundNote } from "@/lib/search/found-notes.ts";

export interface FindRowsProps {
  q: string;
  rows: FoundNote[] | undefined;
  openPath?: string;
  hrefOf: (path: string) => string;
}

export function FindRows({ q, rows, openPath, hrefOf }: FindRowsProps) {
  if (!rows) return null;
  if (!rows.length) return <EmptyState size="sm" title={copy.common.nothingFound} />;
  return (
    <List>
      {rows.map(({ path, title, type, sub, locked }) => (
        <ListRow
          key={path}
          {...typeLook(type)}
          href={hrefOf(path)}
          title={title}
          locked={locked}
          sub={sub || undefined}
          clamp
          end={typeWord(type)}
          current={path === openPath}
          onClick={() => void rememberSearch(q)}
        />
      ))}
    </List>
  );
}
