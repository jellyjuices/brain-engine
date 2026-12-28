import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { openLineOptions } from "@/flows/timeline-flow.ts";
import { longDate, type StoredNote } from "@/lib/notes/model.ts";
import { lineTitle, rawLine, timelineMonths } from "@/lib/notes/timeline.ts";
import type { ChangeLine, Changes } from "@/lib/sync/changes-api.ts";

export interface TimelineMonthsProps {
  changes: Changes;
  notes: StoredNote[];
}

export function TimelineMonths({ changes, notes }: TimelineMonthsProps) {
  const bodies = new Map(notes.map((n) => [n.path, n.body]));

  function canChange(line: ChangeLine) {
    return rawLine(bodies.get(line.path) ?? "", line) !== undefined;
  }

  return timelineMonths(changes.lines, changes.after).map(({ month, label, lines }) => (
    <section key={month}>
      <SectionHeader title={label} count={lines.length} />
      <List>
        {lines.map((line, i) => (
          <ListRow
            key={`${i}:${line.path}:${line.text}`}
            title={lineTitle(line.text)}
            clamp
            sub={longDate(line.date)}
            end={copy.ask.origin[line.origin]}
            mark={line.isNew ? copy.ask.newMark : undefined}
            onClick={canChange(line) ? () => void openLineOptions(line) : undefined}
          />
        ))}
      </List>
    </section>
  ));
}
