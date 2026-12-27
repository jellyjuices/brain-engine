import { ListRow, type ListRowProps } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { dateWithYear } from "@/lib/notes/model.ts";
import styles from "./answer-entry.module.css";

interface DatedText {
  date: string;
  text: string;
}

export interface AnswerEntryProps extends Pick<ListRowProps, "href" | "onClick"> {
  newest: DatedText;
  older: DatedText[];
  sub: string;
}

export function AnswerEntry({ newest, older, sub, href, onClick }: AnswerEntryProps) {
  return (
    <div className={styles.answerEntry}>
      <ListRow title={newest.text} sub={sub} href={href} onClick={onClick} />
      {older.map(({ date, text }) => (
        <div key={`${date}:${text}`} className={styles.earlier}>
          <ListRow
            size="sm"
            title={text}
            sub={copy.ask.earlierAnswer(dateWithYear(date))}
            href={href}
            onClick={onClick}
          />
        </div>
      ))}
    </div>
  );
}
