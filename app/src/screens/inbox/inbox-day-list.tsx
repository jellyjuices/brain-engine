import type { InboxRow } from "@/lib/notes/found-rows.ts";
import { List } from "@/components/list/list.tsx";
import { FoundRow } from "@/components/found-row/found-row.tsx";
import { CaptureRow, type CaptureRowProps } from "./capture-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";

interface InboxDayListProps extends Omit<CaptureRowProps, "note"> {
  label: string;
  rows: InboxRow[];
}

export function InboxDayList({ label, rows, ...capture }: InboxDayListProps) {
  return (
    <section>
      <SectionHeader title={label} />
      <List>
        {rows.map((row) =>
          row.kind === "capture" ? (
            <CaptureRow key={row.key} note={row.note} {...capture} />
          ) : (
            <FoundRow key={row.key} found={row.found} />
          ),
        )}
      </List>
    </section>
  );
}
