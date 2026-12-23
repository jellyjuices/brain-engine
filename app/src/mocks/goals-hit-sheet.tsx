import { toast } from "@/components/toast/toast-store.ts";
import { useGoalsMock } from "./goals-context.ts";
import { LineForm } from "./goals-hit-steps.tsx";
import { lineText } from "./goals-lines.ts";
import type { Goal, Line } from "./goals-types.ts";
import { SHEET_WORDS as S } from "./goals-words.ts";

export function LineSheet({ goal, line }: { goal: Goal; line?: Line }) {
  const { saveLine, closeSheet } = useGoalsMock();
  return (
    <LineForm
      title={line ? S.editTarget : S.addTarget}
      line={line}
      onSave={(next) => {
        saveLine(goal.id, next.id, next);
        closeSheet();
        toast(line ? S.changed : S.added, { detail: lineText(next) });
      }}
    />
  );
}
