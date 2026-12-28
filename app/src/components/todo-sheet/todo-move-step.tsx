import { LinkStep } from "@/components/picker-sheet/link-step.tsx";
import { useNotes } from "@/hooks/use-notes.ts";
import { isPickable } from "@/lib/notes/types.ts";
import type { TodoStepProps } from "./todo-menu.tsx";

export function TodoMoveStep({ todo, finish, show }: TodoStepProps) {
  const notes = useNotes() ?? [];
  return (
    <LinkStep
      notes={notes.filter((note) => isPickable(note) && note.path !== todo.path)}
      onBack={() => show("menu")}
      onPick={(into) => finish({ kind: "moveLine", into })}
    />
  );
}
