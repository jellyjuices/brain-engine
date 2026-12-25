import { TimelineEntry } from "@/components/timeline-entry/timeline-entry.tsx";
import { kindLook } from "@/lib/notes/kinds.ts";
import { dayLabel, isSettled, type GrowthLine, type Later } from "./growth-data.ts";
import { GROWTH_WORDS } from "./growth-words.ts";
import styles from "./growth-mock.module.css";

export function GrowthPair({
  line,
  later,
  about,
  onOpen,
}: {
  line: GrowthLine;
  later: Later[];
  about?: string;
  onOpen?: () => void;
}) {
  return (
    <div className={styles.pair}>
      <TimelineEntry
        date={line.date}
        dateLabel={dayLabel(line.date)}
        kind={GROWTH_WORDS.first}
        about={about}
        aboutIcon={kindLook("lens").icon}
        text={line.text}
        before={isSettled(line) ? GROWTH_WORDS.settled : undefined}
        onOpen={onOpen}
      />
      {later.map((next) => (
        <div key={next.date} className={styles.later}>
          <TimelineEntry
            date={next.date}
            dateLabel={dayLabel(next.date)}
            kind={next.held ? GROWTH_WORDS.same : GROWTH_WORDS.changed}
            text={next.text}
            onOpen={onOpen}
          />
        </div>
      ))}
    </div>
  );
}
