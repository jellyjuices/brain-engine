import { DayStep } from "@/components/calendar/day-step.tsx";
import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { LinkStep } from "@/components/picker-sheet/link-step.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { copy } from "@/content/index.ts";
import { linkTo } from "@/lib/notes/link-choices.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { GoalDayStep } from "@/screens/goal/goal-day-step.tsx";
import type { EditorSample, EditorValues, FieldId } from "./editor-data.ts";
import { sampleLinks } from "./editor-sheet-step.tsx";

interface PickerProps {
  values: EditorValues;
  onPick: (change: EditorValues) => void;
}

function PageWhenStep({ sample, values, onPick }: PickerProps & { sample: EditorSample }) {
  function pick(when: string) {
    onPick({ when });
  }
  if (sample.kind !== "goal")
    return <DayStep title={copy.todo.setDate} value={values.when} max={todayIso()} onPick={pick} />;
  return (
    <GoalDayStep
      title={copy.goals.options.dateTitle(sample.title)}
      start={values.when}
      min={todayIso()}
      buttonLabel={copy.goals.options.setTo}
      onPick={pick}
    />
  );
}

async function pickWhy(why?: string): Promise<EditorValues | null> {
  const next = await oneFieldSheet({ ...copy.goals.whySheet, label: copy.goals.why }, why);
  return next === null ? null : { why: next };
}

export function pickOnPage(
  id: FieldId,
  sample: EditorSample,
  values: EditorValues,
): Promise<EditorValues | null> {
  if (id === "why") return pickWhy(values.why);
  return openSheet<EditorValues>(sample.title, (finish) => {
    if (id === "link")
      return (
        <LinkStep
          notes={sampleLinks(sample.title)}
          onPick={(note) => finish({ link: linkTo(note) })}
        />
      );
    return <PageWhenStep values={values} onPick={finish} sample={sample} />;
  });
}
