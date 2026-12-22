import { Sheet } from "@/components/sheet/sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";
import { ActionList } from "./goals-actions.tsx";
import { TextSheet } from "./goals-add-sheets.tsx";
import { useGoalsMock } from "./goals-context.ts";
import { KeptSheet, LineSheet } from "./goals-hit-sheet.tsx";
import { OptionsSheet } from "./goals-options-sheet.tsx";
import type { Goal, SheetAsk } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";

function SheetBody({ ask, goal }: { ask: SheetAsk; goal?: Goal }) {
  if (ask.kind === "actions")
    return (
      <>
        <SheetHead title={W.doNow} />
        <ActionList all />
      </>
    );
  if (ask.kind === "text") return <TextSheet field={ask.field} goal={goal} />;
  if (!goal) return null;
  if (ask.kind === "kept") return <KeptSheet goal={goal} text={ask.text} before={ask.before} />;
  return ask.kind === "line" ? (
    <LineSheet goal={goal} line={ask.line} />
  ) : (
    <OptionsSheet goal={goal} />
  );
}

export function GoalsSheetHost() {
  const { closeSheet, goals, sheet } = useGoalsMock();
  if (!sheet) return null;
  const goalId = "goalId" in sheet ? sheet.goalId : undefined;
  const goal = goals.find((g) => g.id === goalId);
  return (
    <Sheet
      key={sheet.kind}
      open
      title={goal?.title ?? W.title}
      hideTitle
      closeLabel={copy.common.close}
      onOpenChange={(open) => !open && closeSheet()}
    >
      <SheetBody ask={sheet} goal={goal} />
    </Sheet>
  );
}
