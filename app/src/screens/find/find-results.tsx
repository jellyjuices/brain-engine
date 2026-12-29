import { SubjectCard } from "@/components/subject-card/subject-card.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { noteHref, todayIso, type StoredNote } from "@/lib/notes/model.ts";
import { closedCard } from "@/lib/notes/closed-card.ts";
import { isLockedAt } from "@/lib/notes/locks.ts";
import { rememberSearch } from "@/lib/notes/recent-searches.ts";
import type { RemoteSearch } from "@/lib/notes/server-search.ts";
import { buildCard, cardHasContent, hasTimeline, matchSubject } from "@/lib/notes/subject-card.ts";
import { typeLook, typeWord } from "@/lib/notes/kinds.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { AnswerRow } from "./answer-row.tsx";
import { useDeviceFind } from "./use-device-find.ts";
import { copy } from "@/content/index.ts";
import { TimelineLink } from "@/components/timeline-link/timeline-link.tsx";
import type { ReactNode } from "react";
import { readQuestion } from "@shared/ask/question.ts";

export interface FindResultsProps {
  q: string;
  notes: StoredNote[];
  remote: RemoteSearch | null;
  generated?: ReactNode;
}

type FoundNote = NonNullable<ReturnType<typeof useDeviceFind>>["notes"][number];

function anyCard(q: string, notes: StoredNote[], remote: RemoteSearch | null) {
  if (remote?.q === q) return remote.card;
  const subject = matchSubject(notes, q);
  return subject ? buildCard(notes, subject, todayIso()) : undefined;
}

export function findCard(q: string, notes: StoredNote[], remote: RemoteSearch | null) {
  const card = anyCard(q, notes, remote);
  if (!card || isLockedAt(notes, card.subject.path)) return undefined;
  return closedCard(card, notes);
}

export function FindResults({ q, notes, remote, generated }: FindResultsProps) {
  const found = useDeviceFind(q, notes);
  const card = findCard(q, notes, remote);

  const isQuestion = readQuestion(q).isQuestion;
  const generatedPart = isQuestion ? generated : undefined;

  if (!found) return generatedPart ?? null;
  const others = found.notes.filter((x) => x.path !== card?.subject.path);
  const answer = found.answer;
  const answerNote = answer && found.notes.find((x) => x.path === answer.path);

  if (!card && !others.length)
    return generatedPart ?? <EmptyState size="sm" title={copy.common.nothingFound} />;
  return (
    <>
      {card && hasTimeline(card.subject) && (
        <TimelineLink path={card.subject.path} sub={card.subject.title} />
      )}
      {generatedPart}
      {card && <SubjectCard card={card} heading bare={!cardHasContent(card) && !others.length} />}
      {!isQuestion && answer && answerNote && (
        <AnswerRow
          answer={answer}
          noteTitle={answerNote.title}
          onPick={() => void rememberSearch(q)}
        />
      )}
      {others.length > 0 && (
        <FoundNotes q={q} notes={others} title={card ? copy.notes.more : copy.notes.notes} />
      )}
    </>
  );
}

function FoundNotes({ q, notes, title }: { q: string; notes: FoundNote[]; title: string }) {
  return (
    <>
      <SectionHeader title={title} />
      <List>
        {notes.map((x) => (
          <ListRow
            key={x.path}
            {...typeLook(x.type)}
            href={noteHref(x.path)}
            title={x.title}
            locked={x.locked}
            clamp
            end={typeWord(x.type)}
            sub={x.sub || undefined}
            onClick={() => void rememberSearch(q)}
          />
        ))}
      </List>
    </>
  );
}
