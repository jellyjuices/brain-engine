import clsx from "clsx";
import { type AnswerView } from "./use-answer.ts";
import { copy } from "@/content/index.ts";
import { Icon } from "@/components/icon/icon.tsx";
import { SparkleIcon } from "@phosphor-icons/react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { typeLook } from "@/lib/notes/kinds.ts";
import { niceDate, noteHref } from "@/lib/notes/model.ts";
import styles from "./ask-answer.module.css";

export function AskAnswer({ view, onRetry }: { view: AnswerView; onRetry: () => void }) {
  if (view.state === "idle") {
    return null;
  }

  if (view.state === "working") {
    return (
      <List>
        <ListRow title={copy.ask.working} busy />
      </List>
    );
  }

  if (view.state === "failed") {
    return (
      <EmptyState
        size="sm"
        title={copy.ask.failed}
        body={copy.ask.failedBody}
        action={
          <Button variant="outlined" size="sm" onClick={onRetry}>
            {copy.ask.tryAgain}
          </Button>
        }
      />
    );
  }

  if (view.state === "none") {
    return <p className={clsx(styles.big, styles.none)}>{copy.ask.noAnswer}</p>;
  }

  return (
    <section aria-live="polite">
      <div className={styles.card}>
        <p className={styles.label}>
          <Icon icon={SparkleIcon} />
          {copy.ask.generated}
        </p>
        <p className={styles.big}>{view.answer}</p>
      </div>
      {view.sources.length > 0 && (
        <>
          <SectionHeader title={copy.ask.sources} count={view.sources.length} />
          <List>
            {view.sources.map((source) => (
              <ListRow
                key={source.path + source.line}
                {...typeLook(source.type)}
                href={noteHref(source.path)}
                title={source.title}
                clamp
                sub={
                  <span>
                    {niceDate(source.date)}
                    {" · "}
                    {source.text}
                  </span>
                }
              />
            ))}
          </List>
        </>
      )}
    </section>
  );
}
