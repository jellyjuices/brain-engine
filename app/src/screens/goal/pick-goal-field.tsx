import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { copy } from "@/content/index.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { GoalAreasStep } from "./goal-areas-step.tsx";
import { GoalDayStep } from "./goal-day-step.tsx";

export function pickWhy(why = ""): Promise<string | null> {
  const words = { ...copy.goals.whySheet, label: copy.goals.why, multiline: true };
  return oneFieldSheet(words, why);
}

export function pickGoalDay(goal: string, day: string | undefined): Promise<string | null> {
  const words = copy.goals.options;
  const title = words.dateTitle(goal);
  return openSheet<string>(title, (finish) => (
    <GoalDayStep
      title={title}
      start={day}
      min={todayIso()}
      buttonLabel={words.setTo}
      onPick={finish}
    />
  ));
}

export function pickAreas(areas: string[]): Promise<string[] | null> {
  return openSheet<string[]>(copy.goals.options.areas, (finish) => (
    <GoalAreasStep areas={areas} onPick={finish} />
  ));
}
