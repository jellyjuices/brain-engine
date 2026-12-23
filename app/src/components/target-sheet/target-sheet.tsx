import { leaveUnsaved } from "@/components/sheet/leave-sheet.ts";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { copy } from "@/content/index.ts";
import { sameDraft, type TargetDraft } from "@/lib/notes/target-draft.ts";
import { TargetForm } from "./target-form.tsx";

export type TargetAnswer = { kind: "save"; draft: TargetDraft } | { kind: "delete" };

export async function targetSheet(
  saved: TargetDraft,
  typed: TargetDraft = saved,
): Promise<TargetAnswer | null> {
  const words = copy.goals.target;
  const isNew = saved.was === undefined;
  const title = isNew ? copy.goals.addTarget : words.change;
  const live = { draft: typed };
  const answer = await openSheet<TargetAnswer>(title, (finish) => (
    <TargetForm
      title={title}
      start={typed}
      onChange={(draft) => (live.draft = draft)}
      onSave={(draft) => finish({ kind: "save", draft })}
      onDelete={isNew ? undefined : () => finish({ kind: "delete" })}
    />
  ));
  if (answer || sameDraft(saved, live.draft)) return answer;
  return (await leaveUnsaved(words.what)) ? null : targetSheet(saved, live.draft);
}
