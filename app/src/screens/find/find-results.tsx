import type { ReactNode } from "react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { TimelineLink } from "@/components/timeline-link/timeline-link.tsx";
import { copy } from "@/content/index.ts";
import { todayIso, type StoredNote } from "@/lib/notes/model.ts";
import type { RemoteSearch } from "@/lib/notes/server-search.ts";
import { buildCard, matchSubject } from "@/lib/notes/subject-card.ts";
import { readQuestion } from "@shared/ask/question.ts";
import { FoundParts } from "./found-parts.tsx";
import styles from "./find.module.css";
import { useDeviceFind } from "./use-device-find.ts";

export interface FindResultsProps {
  q: string;
  notes: StoredNote[];
  remote: RemoteSearch | null;
  generated?: ReactNode;
  helperOff?: boolean;
}

function findCard(q: string, notes: StoredNote[], remote: RemoteSearch | null) {
  if (remote?.q === q) return remote.card;
  const subject = matchSubject(notes, readQuestion(q).terms);
  return subject ? buildCard(notes, subject, todayIso()) : undefined;
}

export function FindResults({ q, notes, remote, generated, helperOff }: FindResultsProps) {
  const found = useDeviceFind(q, notes);
  const card = findCard(q, notes, remote);
  const { isQuestion } = readQuestion(q);
  const answerPart = isQuestion ? generated : undefined;
  const nothing = !!found && !card && !found.notes.length;

  return (
    <>
      {card && <TimelineLink path={card.subject.path} title={card.subject.title} />}
      {answerPart}
      {helperOff && <p className={styles.off}>{copy.ask.findOff}</p>}
      {found && <FoundParts found={found} card={card} isQuestion={isQuestion} />}
      {nothing && !answerPart && <EmptyState size="sm" title={copy.common.nothingFound} />}
    </>
  );
}
