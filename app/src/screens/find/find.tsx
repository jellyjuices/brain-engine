import styles from "./find.module.css";
import { useEffect, useRef } from "react";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { AskButton } from "@/components/ask-button/ask-button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { SearchInput } from "@/components/field/search-input.tsx";
import { SyncStatus } from "@/components/sync-status/sync-status.tsx";
import { useNotesState } from "@/hooks/use-notes-state.ts";
import { rememberSearch } from "@/lib/notes/recent-searches.ts";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { DesktopSplit } from "@/shell/split/desktop-split.tsx";
import { FindBody } from "./find-body.tsx";
import { findItem } from "./find-item.tsx";
import { useFindResults } from "./use-find-results.ts";
import { copy } from "@/content/index.ts";

export function FindScreen() {
  const { notes, state, retry } = useNotesState();
  const { split } = useDesktopLayout();
  const input = useRef<HTMLInputElement>(null);
  const results = useFindResults(notes);
  const { value, type, q, open } = results;
  const isReady = !!notes && state === "ready";
  const isEmpty = split && isReady && notes.length === 0;

  useEffect(() => {
    requestAnimationFrame(() => input.current?.focus());
  }, []);

  function search(next: string) {
    type(next);
    input.current?.focus();
  }

  const list = (
    <>
      <PageHeader title={copy.nav.search} action={<AskButton />} />
      <SearchInput
        inputRef={input}
        placeholder={copy.notes.searchPlaceholder}
        autoFocus={false}
        value={value}
        onChange={(next) => (next ? type(next) : search(next))}
        onEnter={() => {
          void rememberSearch(value);
          input.current?.blur();
        }}
      />
      <SyncStatus />
      {!isEmpty && (
        <div className={styles.results} aria-live="polite">
          <FindBody
            results={results}
            notes={notes}
            state={state}
            onRetry={retry}
            onRecent={search}
          />
        </div>
      )}
    </>
  );

  return (
    <DesktopSplit
      title={copy.nav.search}
      list={list}
      item={isReady ? findItem(results, split) : undefined}
      empty={isEmpty && <EmptyState {...copy.notes.findEmpty} />}
      keepColumns
      itemKey={open ?? q}
      itemLabel={copy.notes.findResult}
      picked={results.picked}
    />
  );
}
