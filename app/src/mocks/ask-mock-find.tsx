import { useState } from "react";
import { ClockCounterClockwiseIcon, SparkleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { SearchInput } from "@/components/field/search-input.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { FindResults } from "@/screens/find/find-results.tsx";
import { RecentChips } from "@/screens/find/recent-chips.tsx";
import { AskAnswer } from "./ask-mock-answer.tsx";
import { CARD, NOTES, type Answering } from "./ask-mock-data.ts";
import type { Go } from "./ask-mock-go.ts";
import { MockPage, RESULTS } from "./ask-mock-page.tsx";
import { Toasts } from "@/components/toast/toasts.tsx";
import { useAnswering } from "./ask-mock-use-answering.ts";
import { ASK_WORDS, HISTORY_WORDS } from "./ask-mock-words.ts";

const ASKING = /^(who|what|when|where|why|how|which|is|are|do|does|did|can|should|will)\b/i;

function isQuestion(text: string) {
  const t = text.trim();
  return t.endsWith("?") || ASKING.test(t);
}

export type FindMock = { q: string; helper: boolean; start?: Answering | "idle" };

export function MockFind({ q: first, helper, start = "idle", go }: FindMock & { go: Go }) {
  const [value, setValue] = useState(first);
  const q = value.trim();
  const remote = /sam/i.test(q) ? { q, card: CARD, hits: [] } : null;
  const [answering, setAnswering] = useAnswering<"idle">(start, remote ? "answer" : "none");

  function type(next: string) {
    setValue(next);
    setAnswering(helper && isQuestion(next) ? "working" : "idle");
  }

  return (
    <MockPage
      header={
        <PageHeader
          title={copy.nav.find}
          action={
            <Button
              variant="outlined"
              size="sm"
              icon={SparkleIcon}
              disabled={!helper}
              onClick={() => go("ask")}
            >
              {ASK_WORDS.title}
            </Button>
          }
        />
      }
    >
      <SearchInput
        value={value}
        placeholder={ASK_WORDS.findPlaceholder}
        autoFocus={false}
        onChange={type}
      />
      <div style={RESULTS} aria-live="polite">
        {!q ? (
          <RecentChips onPick={type} />
        ) : (
          <>
            <FindResults q={q} notes={NOTES} remote={remote} />
            {remote && (
              <List>
                <ListRow
                  icon={ClockCounterClockwiseIcon}
                  shape="person"
                  title={HISTORY_WORDS.button}
                  sub={CARD.subject.title}
                  chevron
                  onClick={() => go("timeline")}
                />
              </List>
            )}
            {!helper && (
              <p style={{ margin: 0, color: "var(--text-secondary)" }}>{ASK_WORDS.findOff}</p>
            )}
            {helper && answering !== "idle" && (
              <AskAnswer state={answering} onRetry={() => setAnswering("working")} />
            )}
          </>
        )}
      </div>
      <Toasts />
    </MockPage>
  );
}
