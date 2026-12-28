import { createRef } from "react";
import { KindIcon } from "@/components/kind-icon/kind-icon.tsx";
import { leaveUnsaved } from "@/components/sheet/leave-sheet.ts";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { copy } from "@/content/index.ts";
import { isSameEdit, type EditDraft } from "@/lib/notes/edit-draft.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { todoTitle } from "@/lib/notes/todo-title.ts";
import { EditForm } from "./edit-form.tsx";
import type { EditFormHandle, EditThing } from "./use-edit-form.ts";
import styles from "./edit-sheet.module.css";

export async function editSheet(
  thing: EditThing,
  saved: EditDraft,
  typed: EditDraft = saved,
  onChange?: (draft: EditDraft) => void,
): Promise<EditDraft | null> {
  const look = kindLook(thing.shape);
  const live = { draft: typed };
  const form = createRef<EditFormHandle>();

  function keep(draft: EditDraft) {
    live.draft = draft;
    onChange?.(draft);
  }

  const answer = await openSheet<EditDraft>(
    copy.notes.editName(todoTitle(saved.title)),
    (finish) => <EditForm ref={form} thing={thing} start={typed} onChange={keep} onSave={finish} />,
    <span className={styles.context}>
      <KindIcon name={look.shape} icon={look.icon} />
      {thing.kindLabel}
    </span>,
    (_, by) => form.current?.leave(by),
  );
  if (isSameEdit(saved, live.draft)) return null;
  if (answer) return answer;
  const leave = await leaveUnsaved(copy.notes.theKind(thing.kindLabel));
  return leave ? null : editSheet(thing, saved, live.draft, onChange);
}
