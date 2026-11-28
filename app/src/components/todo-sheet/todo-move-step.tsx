import { SubjectPickerBody } from "@/components/picker-sheet/subject-picker-sheet.tsx";
import { noteItemsOf } from "@/components/picker-sheet/picker-sheet.tsx";
import { useNotes } from "@/hooks/use-notes.ts";
import { SUBJECT_TYPES } from "@/lib/notes/types.ts";
import type { TodoStepProps } from "./todo-menu.tsx";
import { copy } from "@/content/index.ts";

export function TodoMoveStep({ todo, finish, show }: TodoStepProps) {
  const notes = useNotes();
  const items = noteItemsOf(
    notes ?? [],
    (n) => SUBJECT_TYPES.includes(n.type ?? "") && n.path !== todo.path,
  );
  return (
    <SubjectPickerBody
      title={copy.line.pickSubject}
      items={items}
      placeholder={copy.line.findSubject}
      existingOnly
      onBack={() => show("menu")}
      onPick={(pick) => "note" in pick && finish({ kind: "moveLine", into: pick.note })}
    />
  );
}
