import { Calendar } from "@/components/calendar/calendar.tsx";
import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { noteItemsOf } from "@/components/picker-sheet/picker-sheet.tsx";
import { SubjectPickerBody } from "@/components/picker-sheet/subject-picker-sheet.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { TagPicker } from "@/components/tag-picker/tag-picker.tsx";
import { copy } from "@/content/index.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { GoalDayStep } from "@/screens/goal/goal-day-step.tsx";
import type { EditorSample, EditorValues, FieldId } from "./editor-data.ts";
import { SAMPLE_NOTES, SAMPLE_TAGS } from "./editor-fields.ts";

interface PickerProps {
  values: EditorValues;
  onPick: (change: EditorValues) => void;
  onBack?: () => void;
}

export function TagsStep({ values: { tags = [] }, onPick, onBack }: PickerProps) {
  return (
    <TagPicker
      title={copy.line.tags}
      tags={[...new Set([...SAMPLE_TAGS, ...tags])]}
      picked={tags}
      onBack={onBack}
      onSave={(picked) => onPick({ tags: picked })}
    />
  );
}

export function LinkStep({ own, onPick, onBack }: PickerProps & { own: string }) {
  return (
    <SubjectPickerBody
      title={copy.line.pickSubject}
      placeholder={copy.line.searchSubject}
      items={noteItemsOf(SAMPLE_NOTES, (note) => note.title !== own)}
      existingOnly
      onBack={onBack}
      onPick={(pick) => "note" in pick && onPick({ link: pick.note })}
    />
  );
}

export function DayStep({
  title,
  value = todayIso(),
  max,
  onPick,
  onBack,
}: {
  title: string;
  value?: string;
  max?: string;
  onPick: (day: string) => void;
  onBack?: () => void;
}) {
  return (
    <>
      <SheetHead title={title} onBack={onBack} />
      <Calendar today={todayIso()} max={max} value={value} onPick={onPick} />
    </>
  );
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
    const props = { values, onPick: finish };
    if (id === "tags") return <TagsStep {...props} />;
    if (id === "link") return <LinkStep {...props} own={sample.title} />;
    return <PageWhenStep {...props} sample={sample} />;
  });
}
