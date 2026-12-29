import { typeLook } from "@/lib/notes/kinds.ts";
import { SearchList, type SearchItem } from "@/components/search-list/search-list.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { isFiled } from "@/lib/notes/capture.ts";
import { shownName } from "@/lib/notes/locks.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { allNotes } from "@/lib/storage/store.ts";
import { copy } from "@/content/index.ts";

function pickSheet<T>(title: string, placeholder: string, items: SearchItem<T>[]) {
  return openSheet<T>(title, (finish) => (
    <>
      <SheetHead title={title} />
      <SearchList placeholder={placeholder} items={items} onPick={finish} />
    </>
  ));
}

export async function noteItems(
  keep: (n: StoredNote) => boolean = () => true,
): Promise<SearchItem<StoredNote>[]> {
  return noteItemsOf(await allNotes(), keep);
}

export function noteItemsOf(
  notes: StoredNote[],
  keep: (n: StoredNote) => boolean = () => true,
): SearchItem<StoredNote>[] {
  return notes
    .filter((n) => isFiled(n) && keep(n))
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((n) => ({
      key: n.path,
      value: n,
      match: n.title,
      row: { ...typeLook(n.type), ...shownName(n), sub: n.type ?? copy.common.note },
    }));
}

export async function pickNote(
  title: string,
  keep: (n: StoredNote) => boolean = () => true,
): Promise<StoredNote | null> {
  return pickSheet(title, copy.add.searchNotes, await noteItems(keep));
}
