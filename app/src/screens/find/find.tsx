import styles from "./find.module.css";
import { useEffect, useRef, useState } from "react";
import { AskAnswer } from "@/components/ask-answer/ask-answer.tsx";
import { AskButton } from "@/components/ask-button/ask-button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SearchInput } from "@/components/field/search-input.tsx";
import { SyncStatus } from "@/components/sync-status/sync-status.tsx";
import { useHelperState } from "@/hooks/use-helper-state.ts";
import { useNotesState } from "@/hooks/use-notes-state.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { useSyncState } from "@/hooks/use-sync-state.ts";
import { rememberSearch } from "@/lib/notes/recent-searches.ts";
import { FindOutcome } from "./find-outcome.tsx";
import { RecentChips } from "./recent-chips.tsx";
import { useFindAnswer } from "./use-find-answer.ts";
import { useRemoteSearch } from "./use-remote-search.ts";
import { copy } from "@/content/index.ts";

export function FindScreen() {
  const { notes, state, retry } = useNotesState();
  const { offline } = useSyncState();
  const input = useRef<HTMLInputElement>(null);
  const { params } = useRoute();
  const [value, setValue] = useState(params.get("q") ?? "");
  const q = value.trim();
  const { remote, asked } = useRemoteSearch(q, notes);
  const helper = useHelperState(offline);
  const answer = useFindAnswer(q, asked, helper);

  useEffect(() => {
    requestAnimationFrame(() => input.current?.focus());
  }, []);

  return (
    <>
      <PageHeader title={copy.nav.find} action={<AskButton helper={helper} />} />
      <SearchInput
        inputRef={input}
        placeholder={copy.notes.findPlaceholder}
        autoFocus={false}
        value={value}
        onChange={(next) => {
          setValue(next);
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
              setValue(r);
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
            helperOff={answer.isOff && !offline}
            generated={
              answer.view.state !== "idle" && (
                <AskAnswer view={answer.view} onRetry={answer.retry} />
              )
            }
          />
        )}
      </div>
    </>
  );
}
