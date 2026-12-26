import { ListRow } from "@/components/list/list-row.tsx";
import { dateWithYear, type AnswerGroup } from "./growth-data.ts";
import { GROWTH_WORDS } from "./growth-words.ts";
import styles from "./growth-mock.module.css";

export function GrowthPair({
  group,
  sub,
  onOpen,
}: {
  group: AnswerGroup;
  sub: string;
  onOpen?: () => void;
}) {
  const { newest, older } = group;
  return (
    <div className={styles.group}>
      <ListRow title={newest.text} sub={sub} onClick={onOpen} />
      {older.map(({ date, text }) => (
        <div key={date} className={styles.earlier}>
          <ListRow
            size="sm"
            title={text}
            sub={GROWTH_WORDS.earlier(dateWithYear(date))}
            onClick={onOpen}
          />
        </div>
      ))}
    </div>
  );
}
