import { Calendar } from "@/components/calendar/calendar.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { dateText, type Insertion } from "@/lib/notes/insert.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";

export function pickDate(): Promise<Insertion | null> {
  const now = todayIso();
  return openSheet<Insertion>(copy.notes.insertDate, (finish) => (
    <>
      <SheetHead title={copy.notes.insertDate} />
      <Calendar today={now} value={now} onPick={(iso) => finish(dateText(iso))} />
    </>
  ));
}
