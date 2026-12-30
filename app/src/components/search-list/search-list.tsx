import styles from "./search-list.module.css";
import { PlusIcon } from "@/components/icons/phosphor/index.ts";
import { useState } from "react";
import { List } from "@/components/list/list.tsx";
import { ListRow, type ListRowProps } from "@/components/list/list-row.tsx";
import { SearchInput } from "@/components/field/search-input.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { copy } from "@/content/index.ts";

export interface SearchItem<T> {
  key: string;
  value: T;
  match: string;
  row: Omit<ListRowProps, "onClick">;
}

export interface SearchListProps<T> {
  placeholder: string;
  items: SearchItem<T>[];
  onPick: (value: T) => void;
  onAdd?: (name: string) => void;
  newRow?: { title: (name: string) => string; onPick: (name: string) => void };
  chevron?: boolean;
  limit?: number;
}

export function SearchList<T>({
  placeholder,
  items,
  onPick,
  onAdd,
  newRow,
  chevron,
  limit = 30,
}: SearchListProps<T>) {
  const [query, setQuery] = useState("");
  const name = query.trim();
  const q = name.toLowerCase();
  const hits = items.filter((x) => !q || x.match.toLowerCase().includes(q)).slice(0, limit);
  const showAdd = !!onAdd && !!q && !hits.some((x) => x.match.toLowerCase() === q);

  function pickFirst() {
    if (hits[0]) onPick(hits[0].value);
    else if (showAdd) onAdd?.(name);
    else if (newRow && name) newRow.onPick(name);
  }

  return (
    <>
      <SearchInput
        placeholder={placeholder}
        value={query}
        onChange={setQuery}
        onEnter={pickFirst}
      />
      <div className={styles.searchResults}>
        {hits.length || showAdd || newRow ? (
          <List variant="ghost">
            {hits.map((x) => (
              <ListRow
                key={x.key}
                chevron={chevron}
                clamp
                {...x.row}
                onClick={() => onPick(x.value)}
              />
            ))}
            {showAdd && (
              <ListRow
                icon={PlusIcon}
                variant="primary"
                title={copy.common.addItem(name)}
                onClick={() => onAdd?.(name)}
              />
            )}
            {newRow && (
              <ListRow
                icon={PlusIcon}
                variant="primary"
                chevron
                title={newRow.title(name)}
                onClick={() => newRow.onPick(name)}
              />
            )}
          </List>
        ) : (
          <EmptyState size="sm" title={copy.common.nothingFound} />
        )}
      </div>
    </>
  );
}
