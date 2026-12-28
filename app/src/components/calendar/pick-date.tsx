import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { dateText, type Insertion } from "@/lib/notes/insert.ts";
import { copy } from "@/content/index.ts";
import { DayStep } from "./day-step.tsx";

export function pickDate(): Promise<Insertion | null> {
  return openSheet<Insertion>(copy.notes.insertDate, (finish) => (
    <DayStep title={copy.notes.insertDate} onPick={(day) => finish(dateText(day))} />
  ));
}
