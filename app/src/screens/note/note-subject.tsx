import { SubjectCard } from "@/components/subject-card/subject-card.tsx";
import { TimelineLink } from "@/components/timeline-link/timeline-link.tsx";
import type { Card } from "@/lib/notes/card-types.ts";
import { cardHasContent } from "@/lib/notes/subject-card.ts";

export function NoteSubject({ card, editing }: { card: Card; editing: boolean }) {
  return (
    <>
      {cardHasContent(card) && <SubjectCard card={card} />}
      {!editing && <TimelineLink path={card.subject.path} title={card.subject.title} />}
    </>
  );
}
