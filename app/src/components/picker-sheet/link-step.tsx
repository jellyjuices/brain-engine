import type { StoredNote } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";
import { noteItemsOf } from "./picker-sheet.tsx";
import { SubjectPickerBody } from "./subject-picker-sheet.tsx";

export interface LinkStepProps {
  notes: StoredNote[];
  onPick: (note: StoredNote) => void;
  onBack?: () => void;
}

export function LinkStep({ notes, onPick, onBack }: LinkStepProps) {
  return (
    <SubjectPickerBody
      title={copy.line.pickSubject}
      placeholder={copy.line.searchSubject}
      items={noteItemsOf(notes)}
      existingOnly
      onBack={onBack}
      onPick={(pick) => "note" in pick && onPick(pick.note)}
    />
  );
}
