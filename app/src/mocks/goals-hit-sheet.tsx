import { CheckIcon } from "@phosphor-icons/react";
import { AreaSwatch } from "@/components/area-swatch/area-swatch.tsx";
import { Button } from "@/components/button/button.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { useGoalsMock } from "./goals-context.ts";
import { dayLabel, TODAY } from "./goals-dates.ts";
import { LineForm } from "./goals-hit-steps.tsx";
import { lineText } from "./goals-lines.ts";
import type { Goal, Line } from "./goals-types.ts";
import { GOALS_WORDS as W, SHEET_WORDS as S } from "./goals-words.ts";
import styles from "./goals-sheet.module.css";

export interface KeptSheetProps {
  goal: Goal;
  text: string;
  before: Goal;
}

export function KeptSheet({ goal, text, before }: KeptSheetProps) {
  const { change, closeSheet } = useGoalsMock();
  function undo() {
    change(goal.id, () => before);
    closeSheet();
  }
  return (
    <>
      <div className={styles.kept}>
        <span className={styles.badge} aria-hidden>
          <AreaSwatch
            areas={goal.areas.length ? goal.areas : ["general"]}
            shape="toast-success"
            size="lg"
          />
          <Icon icon={CheckIcon} />
        </span>
        <h2 className={styles.keptText}>{text}</h2>
        <p className={styles.quiet}>
          {dayLabel(TODAY)} · {goal.title}
        </p>
        {goal.why && <p className={styles.why}>{goal.why}</p>}
      </div>
      <SheetActions>
        <Button variant="outlined" onClick={undo}>
          {W.undo}
        </Button>
        <Button onClick={closeSheet}>{S.close}</Button>
      </SheetActions>
    </>
  );
}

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
