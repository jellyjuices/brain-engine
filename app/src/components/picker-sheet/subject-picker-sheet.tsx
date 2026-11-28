import { useState } from "react";
import { SearchList, type SearchItem } from "@/components/search-list/search-list.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { SUBJECT_TYPES } from "@/lib/notes/types.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";
import { noteItems } from "./picker-sheet.tsx";
import { SubjectNewStep } from "./subject-new-step.tsx";

export type SubjectPick = { note: StoredNote } | { type: string; name: string };

interface BodyProps {
  title: string;
  items: SearchItem<StoredNote>[];
  onPick: (pick: SubjectPick) => void;
  onBack?: () => void;
  placeholder?: string;
  existingOnly?: boolean;
}

export function SubjectPickerBody({
  title,
  items,
  onPick,
  onBack,
  placeholder = copy.add.searchNotes,
  existingOnly,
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
      <SearchList
        placeholder={placeholder}
        items={items}
        onPick={(note) => onPick({ note })}
        newRow={existingOnly ? undefined : { title: copy.sort.addNew, onPick: setAdding }}
      />
    </>
  );
}

export async function pickSortSubject(title: string): Promise<SubjectPick | null> {
  const items = await noteItems((n) => SUBJECT_TYPES.includes(n.type ?? ""));
  return openSheet<SubjectPick>(title, (finish) => (
    <SubjectPickerBody title={title} items={items} onPick={finish} />
  ));
}
