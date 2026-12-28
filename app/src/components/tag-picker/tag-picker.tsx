import { HashIcon, PlusIcon } from "@phosphor-icons/react";
import { tagSlug } from "@shared/tags/index.ts";
import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { SearchInput } from "@/components/field/search-input.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { canAddTag, tagRows } from "@/lib/notes/tag-order.ts";
import { copy } from "@/content/index.ts";
import styles from "./tag-picker.module.css";

export interface TagPickerProps {
  title: string;
  tags: string[];
  picked: string[];
  onBack?: () => void;
  onSave: (picked: string[]) => void;
}

export function TagPicker({ title, tags, picked: start, onBack, onSave }: TagPickerProps) {
  const [query, setQuery] = useState("");
  const [added, setAdded] = useState<string[]>([]);
  const [picked, setPicked] = useState(start);
  const all = [...tags, ...added];
  const rows = tagRows(all, new Set(picked), query);
  const words = tagSlug(query);
  const showAdd = canAddTag(all, query);
  const changed = picked.length !== start.length || picked.some((t) => !start.includes(t));

  function toggle(tag: string) {
    setPicked((now) => (now.includes(tag) ? now.filter((t) => t !== tag) : [...now, tag]));
  }

  function addNew() {
    setAdded((now) => [...now, words]);
    setPicked((now) => [...now, words]);
    setQuery("");
  }

  return (
    <>
      <SheetHead title={title} onBack={onBack} />
      <SearchInput
        placeholder={copy.line.findTag}
        value={query}
        onChange={setQuery}
        onEnter={showAdd ? addNew : undefined}
      />
      <div className={styles.results}>
        {rows.length || showAdd ? (
          <List variant="ghost">
            {rows.map((r) => (
              <ListRow
                key={r.tag}
                icon={HashIcon}
                title={r.tag}
                checked={r.picked}
                onClick={() => toggle(r.tag)}
              />
            ))}
            {showAdd && (
              <ListRow
                icon={PlusIcon}
                variant="primary"
                title={copy.line.addTag(words)}
                onClick={addNew}
              />
            )}
          </List>
        ) : (
          <EmptyState size="sm" title={copy.common.nothingFound} />
        )}
      </div>
      <SheetActions>
        <Button block disabled={!changed} onClick={() => onSave(picked)}>
          {copy.common.save}
        </Button>
      </SheetActions>
    </>
  );
}
