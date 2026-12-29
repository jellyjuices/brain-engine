import { DayStep } from "@/components/calendar/day-step.tsx";
import { LinkStep } from "@/components/picker-sheet/link-step.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { copy } from "@/content/index.ts";
import { todayIso, type StoredNote } from "@/lib/notes/model.ts";

export function pickPastDay(day: string | undefined): Promise<string | null> {
  const title = copy.todo.setDate;
  return openSheet<string>(title, (finish) => (
    <DayStep title={title} value={day} max={todayIso()} onPick={finish} />
  ));
}

export function pickLinked(notes: StoredNote[]): Promise<StoredNote | null> {
  return openSheet<StoredNote>(copy.line.pickSubject, (finish) => (
    <LinkStep notes={notes} onPick={finish} />
  ));
}
