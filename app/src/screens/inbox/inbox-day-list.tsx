import type { StoredNote } from "@/lib/notes/model.ts";
import type { InboxRow } from "@/lib/notes/found-rows.ts";
import { List } from "@/components/list/list.tsx";
import { FoundRow } from "@/components/found-row/found-row.tsx";
import { CaptureRow } from "./capture-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";

interface InboxDayListProps {
  label: string;
  rows: InboxRow[];
  notes: StoredNote[];
  guesses: ReadonlyMap<string, string>;
}

export function InboxDayList({ label, rows, notes, guesses }: InboxDayListProps) {
  return (
    <section>
      <SectionHeader title={label} />
      <List>
        {rows.map((row) =>
          row.kind === "capture" ? (
            <CaptureRow key={row.key} note={row.note} notes={notes} guesses={guesses} />
          ) : (
            <FoundRow key={row.key} found={row.found} />
          ),
        )}
      </List>
    </section>
  );
}
