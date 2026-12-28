import { ListRow, type ListRowProps } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { dateWithYear } from "@/lib/notes/model.ts";
import { AnswerWords } from "./answer-words.tsx";
import styles from "./answer-entry.module.css";

interface DatedText {
  date: string;
  text: string;
  quote?: string;
  raw?: string;
}

export interface AnswerEntryProps extends Pick<ListRowProps, "href" | "onClick"> {
  newest: DatedText;
  older: DatedText[];
  sub: string;
  from?: string;
}

export function AnswerEntry({ newest, older, sub, from, href, onClick }: AnswerEntryProps) {
  function row({ text, raw, quote }: DatedText, under: string, size?: ListRowProps["size"]) {
    return (
      <>
        <ListRow
          size={size}
          title={from ? <AnswerWords text={text} raw={raw} from={from} /> : text}
          sub={under}
          href={href}
          onClick={onClick}
        />
        {from && quote && <p className={styles.quote}>{copy.ask.inTheirWords(quote)}</p>}
      </>
    );
  }

  return (
    <div className={styles.answerEntry}>
      {row(newest, sub)}
      {older.map((answer) => (
        <div key={`${answer.date}:${answer.text}`} className={styles.earlier}>
          {row(answer, copy.ask.earlierAnswer(dateWithYear(answer.date)), "sm")}
        </div>
      ))}
    </div>
  );
}
