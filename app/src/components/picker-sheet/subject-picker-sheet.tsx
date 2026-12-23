import { useState, type ReactNode } from "react";
import type { NewSubject } from "@shared/groups/index.ts";
import { SearchList, type SearchItem } from "@/components/search-list/search-list.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { typeLook } from "@/lib/notes/kinds.ts";
import { isPickable } from "@/lib/notes/types.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";
import { noteItems } from "./picker-sheet.tsx";
import { SubjectNewStep } from "./subject-new-step.tsx";

export type SubjectPick = { note: StoredNote } | { type: string; name: string };

interface BodyProps {
  title: string;
  items: SearchItem<StoredNote>[];
  fresh?: NewSubject[];
  onPick: (pick: SubjectPick) => void;
  onBack?: () => void;
  placeholder?: string;
  existingOnly?: boolean;
  lead?: ReactNode;
}

function pickItems(
  items: SearchItem<StoredNote>[],
  fresh: NewSubject[],
): SearchItem<SubjectPick>[] {
  const made = fresh.map((s): SearchItem<SubjectPick> => ({
    key: `new:${s.type}:${s.name}`,
    value: s,
    match: s.name,
    row: { ...typeLook(s.type), title: s.name, sub: copy.found.newSubject(s.type) },
  }));
  return [
    ...items.map((x): SearchItem<SubjectPick> => ({ ...x, value: { note: x.value } })),
    ...made,
  ];
}

export function SubjectPickerBody({
  title,
  items,
  fresh = [],
  onPick,
  onBack,
  placeholder = copy.add.searchNotes,
  existingOnly,
  lead,
}: BodyProps) {
  const [adding, setAdding] = useState<string | null>(null);
  if (adding !== null)
    return (
      <SubjectNewStep
        name={adding}
        onBack={() => setAdding(null)}
        onSave={(type, name) => onPick({ type, name })}
      />
    );
  return (
    <>
      <SheetHead title={title} onBack={onBack} />
      {lead}
      <SearchList
        placeholder={placeholder}
        items={pickItems(items, fresh)}
        onPick={onPick}
        newRow={existingOnly ? undefined : { title: copy.sort.addNew, onPick: setAdding }}
      />
    </>
  );
}

export async function pickSortSubject(
  title: string,
  fresh: NewSubject[] = [],
): Promise<SubjectPick | null> {
  const items = await noteItems(isPickable);
  return openSheet<SubjectPick>(title, (finish) => (
    <SubjectPickerBody title={title} items={items} fresh={fresh} onPick={finish} />
  ));
}
