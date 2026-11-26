import { SearchList, type SearchItem } from "@/components/search-list/search-list.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { typeLook } from "@/lib/notes/kinds.ts";
import { copy } from "@/content/index.ts";
import { SUBJECTS, type Move } from "./found-check-data.ts";

const ITEMS: SearchItem<Move>[] = SUBJECTS.map((s) => ({
  key: s.title,
  value: { subject: s.title, areas: s.areas },
  match: s.title,
  row: { ...typeLook(s.type), title: s.title, sub: s.type },
}));

export function pickFakeSubject(): Promise<Move | null> {
  return openSheet<Move>(copy.sort.pickSubject, (finish) => (
    <>
      <SheetHead title={copy.sort.pickSubject} />
      <SearchList
        placeholder={copy.add.searchNotes}
        items={ITEMS}
        onPick={finish}
        newRow={{
          title: copy.sort.addNew,
          onPick: (name) => finish({ subject: name, areas: [] }),
        }}
      />
    </>
  ));
}
