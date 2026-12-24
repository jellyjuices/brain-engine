import { TimelineEntry } from "@/components/timeline-entry/timeline-entry.tsx";
import { dayLabel, GROWTH_WORDS, isSettled, type GrowthLine, type Later } from "./growth-data.ts";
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
    <div>
      <TimelineEntry
        date={line.date}
        dateLabel={dayLabel(line.date)}
        kind={GROWTH_WORDS.first}
        about={about}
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
