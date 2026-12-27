import { AnswerEntry } from "@/components/answer-entry/answer-entry.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { TimelineIllustration } from "@/components/illustration/timeline-illustration.tsx";
import { List } from "@/components/list/list.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { useLoaded } from "@/hooks/use-loaded.ts";
import { longDate, noteHref } from "@/lib/notes/model.ts";
import { answerMonths } from "@/lib/notes/timeline.ts";
import { fetchAnswers } from "@/lib/sync/answers-api.ts";

export function MeAnswers() {
  const { loaded, retry } = useLoaded(fetchAnswers, "answers");
  if (loaded.kind === "loading") return <EmptyState kind="loading" what={copy.ask.answersWhat} />;
  if (loaded.kind === "offline")
    return (
      <EmptyState
        kind="offline"
        title={copy.common.noServer}
        body={copy.ask.answersOffline}
        onRetry={retry}
      />
    );
  if (loaded.kind !== "ready")
    return <EmptyState kind="error" title={copy.ask.timelineFailed} onRetry={retry} />;

  const months = answerMonths(loaded.data);
  if (months.length === 0)
    return <EmptyState title={copy.ask.noAnswers} illustration={<TimelineIllustration />} />;
  return months.map(({ month, label, items }) => (
    <section key={month}>
      <SectionHeader title={label} count={items.length} />
      <List>
        {items.map(({ path, title, newest, older }) => (
          <AnswerEntry
            key={`${path}:${newest.date}:${newest.id}`}
            newest={newest}
            older={older}
            sub={`${longDate(newest.date)} · ${title}`}
            href={noteHref(path)}
          />
        ))}
      </List>
    </section>
  ));
}
