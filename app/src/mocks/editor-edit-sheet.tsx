import { createRef } from "react";
import { KindIcon } from "@/components/kind-icon/kind-icon.tsx";
import { leaveUnsaved } from "@/components/sheet/leave-sheet.ts";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { todoTitle } from "@/lib/notes/todo-title.ts";
import { EDITOR_WORDS, type EditorSample, type SheetDraft } from "./editor-data.ts";
import { SheetForm, type SheetFormHandle } from "./editor-sheet-form.tsx";
import styles from "./editor-mock.module.css";

function isSame(a: SheetDraft, b: SheetDraft) {
  return JSON.stringify(a) === JSON.stringify(b);
}

async function askSheet(
  sample: EditorSample,
  saved: SheetDraft,
  typed: SheetDraft = saved,
): Promise<SheetDraft | null> {
  const look = kindLook(sample.shape);
  const live = { draft: typed };
  const form = createRef<SheetFormHandle>();
  const answer = await openSheet<SheetDraft>(
    EDITOR_WORDS.edit(todoTitle(saved.title)),
    (finish) => (
      <SheetForm
        ref={form}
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
    (_, by) => form.current?.leave(by),
  );
  if (isSame(saved, live.draft)) return null;
  if (answer) return answer;
  const leave = await leaveUnsaved(EDITOR_WORDS.the(sample.kindLabel));
  return leave ? null : askSheet(sample, saved, live.draft);
}

export async function editSheet(
  sample: EditorSample,
  saved: SheetDraft,
  keep: (draft: SheetDraft) => void,
) {
  const next = await askSheet(sample, saved);
  if (!next) return;
  keep(next);
  toast(EDITOR_WORDS.saved(todoTitle(next.title)), {
    action: { label: copy.common.undo, onClick: () => keep(saved) },
  });
}
