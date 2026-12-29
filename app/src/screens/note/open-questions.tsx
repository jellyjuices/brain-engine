import { niceDate, type StoredNote } from "@/lib/notes/model.ts";
import { openLinesIn } from "@shared/line/index.ts";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { List } from "@/components/list/list.tsx";
import { TimelineEntry } from "@/components/timeline-entry/timeline-entry.tsx";
import { openQuestionMenu } from "@/lib/flows/intake/open-question-flow.ts";
import { copy } from "@/content/index.ts";

export function OpenQuestions({ note }: { note: StoredNote }) {
  const lines = openLinesIn(note.body);
  if (lines.length === 0) return null;
  return (
    <section>
      <SectionHeader title={copy.line.openQuestions} count={lines.length} as="h3" />
      <List variant="plain">
        {lines.map((question) => (
          <TimelineEntry
            key={question.line}
            date={question.date}
            dateLabel={niceDate(question.date)}
            kind={copy.line.openKind}
            text={question.text}
            onOpen={() => void openQuestionMenu(note, question)}
          />
        ))}
      </List>
    </section>
  );
}
