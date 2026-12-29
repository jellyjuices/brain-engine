import { useState } from "react";
import { addDays } from "@shared/todos/index.ts";
import type { GoalView } from "@shared/todos/index.ts";
import { openSheet, type Finish } from "@/components/sheet/open-sheet.tsx";
import { copy } from "@/content/index.ts";
import { todayIso } from "@/lib/notes/model.ts";
import type { GoalTiePayload, TieEnd } from "@/lib/sync/goal-writes.ts";
import { GoalAreasStep } from "./goal-areas-step.tsx";
import { GoalDayStep } from "./goal-day-step.tsx";
import { GoalLinkStep } from "./goal-link-step.tsx";
import { GoalOptionsMenu } from "./goal-options-menu.tsx";

export type GoalOption =
  | { kind: "edit" }
  | { kind: "why" | "title" | "target" | "done" | "archived" | "delete" }
  | { kind: "date" | "pause"; day: string }
  | { kind: "areas"; areas: string[] }
  | { kind: "tie"; other: TieEnd; tie: GoalTiePayload["kind"] };

export type GoalOptionStep = "menu" | "areas" | "date" | "link" | "pause";

interface GoalOptionsProps {
  goal: GoalView;
  finish: Finish<GoalOption>;
}

function GoalOptions({ goal, finish }: GoalOptionsProps) {
  const [step, setStep] = useState<GoalOptionStep>("menu");
  const words = copy.goals.options;
  const today = todayIso();

  function toMenu() {
    setStep("menu");
  }

  if (step === "areas")
    return (
      <GoalAreasStep
        areas={goal.areas}
        onPick={(areas) => finish({ kind: "areas", areas })}
        onBack={toMenu}
      />
    );
  if (step === "link") return <GoalLinkStep goal={goal} finish={finish} onBack={toMenu} />;
  if (step === "date")
    return (
      <GoalDayStep
        title={words.dateTitle(goal.title)}
        start={goal.when}
        min={today}
        buttonLabel={words.setTo}
        onPick={(day) => finish({ kind: "date", day })}
        onBack={toMenu}
      />
    );
  if (step === "pause")
    return (
      <GoalDayStep
        title={words.pauseTitle(goal.title)}
        min={addDays(today, 1)}
        buttonLabel={words.pauseUntil}
        onPick={(day) => finish({ kind: "pause", day })}
        onBack={toMenu}
      />
    );
  return <GoalOptionsMenu goal={goal} finish={finish} show={setStep} />;
}

export function goalOptionsSheet(goal: GoalView): Promise<GoalOption | null> {
  return openSheet<GoalOption>(goal.title, (finish) => <GoalOptions goal={goal} finish={finish} />);
}
