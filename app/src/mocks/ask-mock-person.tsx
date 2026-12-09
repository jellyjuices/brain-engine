import { ClockCounterClockwiseIcon, DotsThreeIcon } from "@phosphor-icons/react";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SubjectCard } from "@/components/subject-card/subject-card.tsx";
import { copy } from "@/content/index.ts";
import { CARD } from "./ask-mock-data.ts";
import type { Go } from "./ask-mock-go.ts";
import { MockPage } from "./ask-mock-page.tsx";
import { HISTORY_WORDS } from "./ask-mock-words.ts";

export function MockPerson({ go }: { go: Go }) {
  return (
    <MockPage
      header={
        <PageHeader
          title={CARD.subject.title}
          onBack={() => go("back")}
          action={<IconButton icon={DotsThreeIcon} label={copy.notes.options} onClick={() => {}} />}
        />
      }
    >
      <SubjectCard card={CARD} />
      <List>
        <ListRow
          icon={ClockCounterClockwiseIcon}
          title={HISTORY_WORDS.button}
          sub={HISTORY_WORDS.newChip(3)}
          chevron
          onClick={() => go("timeline")}
        />
      </List>
    </MockPage>
  );
}
