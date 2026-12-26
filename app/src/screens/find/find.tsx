import styles from "./find.module.css";
import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { AskButton } from "@/components/ask-button/ask-button.tsx";
import { SearchInput } from "@/components/field/search-input.tsx";
import { SyncStatus } from "@/components/sync-status/sync-status.tsx";
import { useNotesState } from "@/hooks/use-notes-state.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { rememberSearch } from "@/lib/notes/recent-searches.ts";
import { fromAsk, fromServerSearch, type RemoteSearch } from "@/lib/notes/server-search.ts";
import { api } from "@/lib/sync/api.ts";
import { FindOutcome } from "./find-outcome.tsx";
import { FindAnswer } from "./find-answer.tsx";
import { RecentChips } from "./recent-chips.tsx";
import { copy } from "@/content/index.ts";
import { isTagSearch } from "@/lib/notes/tag-find.ts";
import { readQuestion } from "@shared/ask/question.ts";

const ASK_DELAY = 250;

export function FindScreen() {
  const { notes, state, retry } = useNotesState();
  const input = useRef<HTMLInputElement>(null);
  const { params } = useRoute();
  const [value, setValue] = useState(params.get("q") ?? "");
  const [remote, setRemote] = useState<RemoteSearch | null>(null);
  const q = value.trim();

  useEffect(() => {
    requestAnimationFrame(() => input.current?.focus());
  }, []);

  useEffect(() => {
    setRemote(null);
  }, [notes]);

  useEffect(() => {
    if (q.length < 2 || isTagSearch(q)) return;
    let alive = true;
    const timer = setTimeout(() => {
      const asks = readQuestion(q).isQuestion;
      const read = asks ? fromAsk : fromServerSearch;
      void api(`/api/${asks ? "ask" : "card"}?q=${encodeURIComponent(q)}`).then((res) => {
        if (alive && res.ok) setRemote(read(q, res.data));
      });
    }, ASK_DELAY);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [q]);

  function search(next: string) {
    setRemote(null);
    setValue(next);
  }

  return (
    <>
      <PageHeader title={copy.nav.search} action={<AskButton />} />
      <SearchInput
        inputRef={input}
        placeholder={copy.notes.searchPlaceholder}
        autoFocus={false}
        value={value}
        onChange={(next) => {
          search(next);
          if (!next) input.current?.focus();
        }}
        onEnter={() => {
          void rememberSearch(value);
          input.current?.blur();
        }}
      />
      <SyncStatus />
      <div className={styles.results} aria-live="polite">
        {!q ? (
          <RecentChips
            onPick={(r) => {
              search(r);
              input.current?.focus();
            }}
          />
        ) : (
          <FindOutcome
            q={q}
            notes={notes}
            state={state}
            remote={remote}
            onRetry={retry}
            generated={
              readQuestion(q).isQuestion ? <FindAnswer q={q} remote={remote} /> : undefined
            }
          />
        )}
      </div>
    </>
  );
}
