import { KindIcon } from "@/components/kind-icon/kind-icon.tsx";
import { leaveUnsaved } from "@/components/sheet/leave-sheet.ts";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { kindLook } from "@/lib/notes/kinds.ts";
import { todoTitle } from "@/lib/notes/todo-title.ts";
import { EDITOR_WORDS, type EditorSample, type SheetDraft } from "./editor-data.ts";
import { SheetForm } from "./editor-sheet-form.tsx";
import styles from "./editor-mock.module.css";

function isSame(a: SheetDraft, b: SheetDraft) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export async function editSheet(
  sample: EditorSample,
  saved: SheetDraft,
  typed: SheetDraft = saved,
): Promise<SheetDraft | null> {
  const look = kindLook(sample.shape);
  const live = { draft: typed };
  const answer = await openSheet<SheetDraft>(
    EDITOR_WORDS.edit(todoTitle(saved.title)),
    (finish) => (
      <SheetForm
        sample={sample}
        start={typed}
        onChange={(draft) => (live.draft = draft)}
        onSave={finish}
      />
    ),
    <span className={styles.context}>
      <KindIcon name={look.shape} icon={look.icon} />
      {sample.kindLabel}
    </span>,
  );
  if (answer || isSame(saved, live.draft)) return answer;
  const leave = await leaveUnsaved(EDITOR_WORDS.the(sample.kindLabel));
  return leave ? null : editSheet(sample, saved, live.draft);
}
