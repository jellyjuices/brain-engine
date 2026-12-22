import {
  ArchiveIcon,
  CalendarBlankIcon,
  CheckIcon,
  HeartIcon,
  LinkIcon,
  PauseIcon,
  TargetIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { useGoalsMock } from "./goals-context.ts";
import { dayLabel, TODAY } from "./goals-dates.ts";
import { DayStep } from "./goals-day-step.tsx";
import { LinkStep } from "./goals-link-step.tsx";
import type { Goal } from "./goals-types.ts";
import { GOALS_WORDS as W, SHEET_WORDS as S } from "./goals-words.ts";
import styles from "./goals-sheet.module.css";

type Step = "menu" | "date" | "pause" | "link" | "delete";

export function OptionsSheet({ goal }: { goal: Goal }) {
  const { change, closeSheet, remove, stop } = useGoalsMock();
  const [step, setStep] = useState<Step>("menu");
  function toMenu() {
    setStep("menu");
  }

  if (step === "link") return <LinkStep goal={goal} onBack={toMenu} />;
  if (step === "date")
    return (
      <DayStep
        title={S.dateTitle(goal.title)}
        start={goal.date}
        say={S.setTo}
        onBack={toMenu}
        onPick={(date) => {
          change(goal.id, (old) => ({ ...old, date }));
          closeSheet();
          toast(S.setTo(dayLabel(date)), { detail: goal.title });
        }}
      />
    );
  if (step === "pause")
    return (
      <DayStep
        title={S.pauseTitle(goal.title)}
        say={S.pauseUntil}
        onBack={toMenu}
        onPick={(date) => {
          stop(goal.id, { kind: "paused", date });
          closeSheet();
          toast(S.pausedUntil(dayLabel(date)), { detail: goal.title });
        }}
      />
    );
  if (step === "delete")
    return (
      <>
        <SheetHead title={S.deleteTitle(goal.title)} onBack={toMenu} />
        <p className={styles.quiet}>{S.deleteBody(goal.title)}</p>
        <SheetActions>
          <Button variant="outlined" onClick={closeSheet}>
            {S.keep(goal.title)}
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              closeSheet();
              remove(goal.id);
              toast(S.deleted, { detail: goal.title, tone: "deleted" });
            }}
          >
            {S.delete}
          </Button>
        </SheetActions>
      </>
    );
  return <OptionsMenu goal={goal} onStep={setStep} />;
}

function OptionsMenu({ goal, onStep }: { goal: Goal; onStep: (step: Step) => void }) {
  const { ask, closeSheet, stop } = useGoalsMock();
  const goalId = goal.id;

  function finish(kind: "done" | "archived") {
    const entry = { date: TODAY, kind: "done" as const, text: goal.title };
    stop(goalId, { kind, date: TODAY }, kind === "done" ? entry : undefined);
    closeSheet();
    toast(kind === "done" ? W.done : S.archived, { detail: goal.title });
  }

  return (
    <>
      <SheetHead title={goal.title} />
      <MenuGroups
        groups={[
          [
            {
              id: "why",
              icon: HeartIcon,
              title: goal.why ? W.editWhy : W.addWhy,
              onClick: () => ask({ kind: "text", field: "why", goalId }),
            },
            {
              id: "mark",
              icon: TargetIcon,
              title: W.setMark,
              onClick: () => ask({ kind: "mark", goalId }),
            },
            {
              id: "date",
              icon: CalendarBlankIcon,
              title: goal.date ? S.changeDate : S.setDate,
              chevron: true,
              onClick: () => onStep("date"),
            },
            {
              id: "link",
              icon: LinkIcon,
              title: S.addLink,
              chevron: true,
              onClick: () => onStep("link"),
            },
          ],
          [
            !goal.stop && {
              id: "done",
              icon: CheckIcon,
              title: S.markDone,
              onClick: () => finish("done"),
            },
            !goal.stop && {
              id: "pause",
              icon: PauseIcon,
              title: S.pause,
              chevron: true,
              onClick: () => onStep("pause"),
            },
          ],
          [
            goal.stop?.kind !== "archived" && {
              id: "archive",
              icon: ArchiveIcon,
              title: S.archive,
              variant: "danger",
              onClick: () => finish("archived"),
            },
            {
              id: "delete",
              icon: TrashIcon,
              title: S.delete,
              variant: "danger",
              onClick: () => onStep("delete"),
            },
          ],
        ]}
      />
    </>
  );
}
