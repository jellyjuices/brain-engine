import styles from "./find.module.css";
import { useEffect, useRef } from "react";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { AskButton } from "@/components/ask-button/ask-button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { SearchInput } from "@/components/field/search-input.tsx";
import { SyncStatus } from "@/components/sync-status/sync-status.tsx";
import { useKeptPath } from "@/hooks/use-kept-path.ts";
import { useNotesState } from "@/hooks/use-notes-state.ts";
import { rememberSearch } from "@/lib/notes/recent-searches.ts";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { DesktopSplit } from "@/shell/split/desktop-split.tsx";
import { findHref } from "./find-href.ts";
import { FirstResultPlace, FoundItem, QuestionItem } from "./find-item.tsx";
import { FindOutcome } from "./find-outcome.tsx";
import { FindRows } from "./find-rows.tsx";
import { FindAnswer } from "./find-answer.tsx";
import { RecentChips } from "./recent-chips.tsx";
import { useFindQuery } from "./use-find-query.ts";
import { useFoundRows } from "./use-found-rows.ts";
import { useServerFind } from "./use-server-find.ts";
import { copy } from "@/content/index.ts";
import { isTagSearch } from "@/lib/notes/tag-find.ts";
import { readQuestion } from "@shared/ask/question.ts";
import type { StoredNote } from "@/lib/notes/model.ts";

const NONE: StoredNote[] = [];

export function FindScreen() {
  const { notes, state, retry } = useNotesState();
  const { split } = useDesktopLayout();
  const input = useRef<HTMLInputElement>(null);
  const { value, type, wanted } = useFindQuery();
  const q = value.trim();
  const remote = useServerFind(q, notes);
  const { isQuestion } = readQuestion(q);
  const isTag = isTagSearch(q);
  const isReady = !!notes && state === "ready";
  const isEmpty = split && isReady && notes.length === 0;
  const { fresh, shown } = useFoundRows(q, notes ?? NONE, remote);
  const kept = useKeptPath(isTag || !q ? undefined : fresh, wanted ?? "", q);
  const first = isQuestion || isTag ? undefined : shown?.[0]?.path;
  const open = wanted === null ? first : kept || undefined;
  const hrefOf = split ? (path: string) => findHref(value, path) : undefined;
  const openPath = split ? open : undefined;
  const answer = isQuestion ? <FindAnswer q={q} remote={remote} /> : undefined;

  useEffect(() => {
    requestAnimationFrame(() => input.current?.focus());
  }, []);

  function openItem() {
    if (!isReady) return undefined;
    if (open) return <FoundItem path={open} />;
    if (answer) return <QuestionItem q={q}>{answer}</QuestionItem>;
    return split && !q ? <FirstResultPlace /> : undefined;
  }

  function results() {
    if (!q)
      return (
        <RecentChips
          onPick={(recent) => {
            type(recent);
            input.current?.focus();
          }}
        />
      );
    if (hrefOf && isReady && !isTag)
      return <FindRows q={q} rows={shown} openPath={openPath} hrefOf={hrefOf} />;
    return (
      <FindOutcome
        q={q}
        notes={notes}
        state={state}
        remote={remote}
        onRetry={retry}
        generated={split ? undefined : answer}
        hrefOf={hrefOf}
        openPath={openPath}
      />
    );
  }

  const list = (
    <>
      <PageHeader title={copy.nav.search} action={<AskButton />} />
      <SearchInput
        inputRef={input}
        placeholder={copy.notes.searchPlaceholder}
        autoFocus={false}
        value={value}
        onChange={(next) => {
          type(next);
          if (!next) input.current?.focus();
        }}
        onEnter={() => {
          void rememberSearch(value);
          input.current?.blur();
        }}
      />
      <SyncStatus />
      {!isEmpty && (
        <div className={styles.results} aria-live="polite">
          {results()}
        </div>
      )}
    </>
  );

  return (
    <DesktopSplit
      title={copy.nav.search}
      list={list}
      item={openItem()}
      empty={isEmpty && <EmptyState {...copy.notes.findEmpty} />}
      keepColumns
      itemKey={open ?? q}
      itemLabel={copy.notes.findResult}
      picked={wanted !== null}
    />
  );
}
