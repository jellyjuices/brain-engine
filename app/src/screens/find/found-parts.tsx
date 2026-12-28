import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { SubjectCard } from "@/components/subject-card/subject-card.tsx";
import { copy } from "@/content/index.ts";
import type { Card } from "@/lib/notes/card-types.ts";
import { typeLook } from "@/lib/notes/kinds.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { rememberSearch } from "@/lib/notes/recent-searches.ts";
import { cardHasContent } from "@/lib/notes/subject-card.ts";
import type { DeviceFind } from "@/lib/search/device-find.ts";
import { AnswerRow } from "./answer-row.tsx";

export interface FoundPartsProps {
  found: DeviceFind;
  card?: Card;
  isQuestion: boolean;
}

export function FoundParts({ found, card, isQuestion }: FoundPartsProps) {
  const besides = found.notes.filter((x) => x.path !== card?.subject.path);
  const shownCard = card && (cardHasContent(card) || besides.length > 0) ? card : undefined;
  const others = shownCard ? besides : found.notes;

  function remember() {
    void rememberSearch(found.q);
  }

  return (
    <>
      {shownCard && <SubjectCard card={shownCard} heading />}
      {!isQuestion && <AnswerRow found={found} onPick={remember} />}
      {others.length > 0 && (
        <>
          <SectionHeader title={shownCard ? copy.notes.more : copy.notes.notes} />
          <List>
            {others.map((x) => (
              <ListRow
                key={x.path}
                {...typeLook(x.type)}
                href={noteHref(x.path)}
                title={x.title}
                clamp
                end={x.type}
                sub={x.sub || undefined}
                onClick={remember}
              />
            ))}
          </List>
        </>
      )}
    </>
  );
}
