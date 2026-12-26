import { useEffect, useRef, useState, type ReactNode } from "react";
import { readQuestion } from "@shared/ask/question.ts";
import { AskButton } from "@/components/ask-button/ask-button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { SearchInput } from "@/components/field/search-input.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { typeLook, typeWord } from "@/lib/notes/kinds.ts";
import { isGoalPath, type StoredNote } from "@/lib/notes/model.ts";
import { rememberSearch } from "@/lib/notes/recent-searches.ts";
import { fromAsk, type RemoteSearch } from "@/lib/notes/server-search.ts";
import { matchSubject } from "@/lib/notes/subject-card.ts";
import { isTagSearch } from "@/lib/notes/tag-find.ts";
import { back, go } from "@/lib/platform/router.ts";
import type { FoundNote } from "@/lib/search/found-notes.ts";
import { api } from "@/lib/sync/api.ts";
import { FindAnswer } from "@/screens/find/find-answer.tsx";
import { RecentChips } from "@/screens/find/recent-chips.tsx";
import { TagResults } from "@/screens/find/tag-results.tsx";
import { useDeviceFind } from "@/screens/find/use-device-find.ts";
import { DesktopGoalItem } from "./desktop-goal-item.tsx";
import { useDesktopLayout } from "./desktop-layout.ts";
import { DesktopNoteItem } from "./desktop-note-item.tsx";
import { DesktopSplit } from "./desktop-split.tsx";
import { DESKTOP_WORDS } from "./desktop-words.ts";
import styles from "./desktop.module.css";

const NONE: StoredNote[] = [];
const ASK_DELAY = 250;

function findHref(q: string, open?: string): string {
  return `/find?${new URLSearchParams({ q, ...(open && { open }) })}`;
}

function useAsked(q: string, isQuestion: boolean): RemoteSearch | null {
  const [remote, setRemote] = useState<RemoteSearch | null>(null);
  useEffect(() => {
    if (!isQuestion) return;
    let alive = true;
    const timer = setTimeout(() => {
      void api(`/api/ask?q=${encodeURIComponent(q)}`).then((res) => {
        if (alive && res.ok) setRemote(fromAsk(q, res.data));
      });
    }, ASK_DELAY);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [q, isQuestion]);
  return remote;
}

function useResults(q: string, notes: StoredNote[]): FoundNote[] {
  const found = useDeviceFind(q, notes)?.notes ?? [];
  const subject = q ? matchSubject(notes, q) : undefined;
  if (!subject) return found;
  const { path, title, type, description: sub } = subject;
  return [{ path, title, type, sub }, ...found.filter((one) => one.path !== path)];
}

interface ResultsProps {
  q: string;
  found: FoundNote[];
  open?: string;
  onPick: (path: string) => void;
}

function Results({ q, found, open, onPick }: ResultsProps) {
  const notes = useNotes() ?? NONE;
  if (isTagSearch(q)) return <TagResults q={q} notes={notes} />;
  if (!found.length) return <EmptyState size="sm" title={copy.common.nothingFound} />;
  return (
    <List>
      {found.map(({ path, title, type, sub }) => (
        <ListRow
          key={path}
          {...typeLook(type)}
          title={title}
          sub={sub || undefined}
          clamp
          end={typeWord(type)}
          current={path === open}
          onClick={() => onPick(path)}
        />
      ))}
    </List>
  );
}

function OpenResult({ path }: { path: string }) {
  const { split } = useDesktopLayout();
  const onBack = split ? undefined : () => back("/find");
  return isGoalPath(path) ? (
    <DesktopGoalItem key={path} path={path} onBack={onBack} />
  ) : (
    <DesktopNoteItem key={path} path={path} onBack={onBack} />
  );
}

function NoResultYet({ q, children }: { q: string; children: ReactNode }) {
  if (!children) return <EmptyState title={DESKTOP_WORDS.firstResult} />;
  return (
    <>
      <PageHeader title={q} />
      {children}
    </>
  );
}

function FindBox({ value, onSearch }: { value: string; onSearch: (next: string) => void }) {
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    requestAnimationFrame(() => input.current?.focus());
  }, []);

  return (
    <SearchInput
      inputRef={input}
      placeholder={copy.notes.searchPlaceholder}
      autoFocus={false}
      value={value}
      onChange={onSearch}
      onEnter={() => void rememberSearch(value)}
    />
  );
}

function firstOf(q: string, isQuestion: boolean, found: FoundNote[]): string | undefined {
  return !q || isQuestion || isTagSearch(q) ? undefined : found[0]?.path;
}

export function DesktopFind() {
  const { params } = useRoute();
  const { split } = useDesktopLayout();
  const notes = useNotes() ?? NONE;
  const [value, setValue] = useState(params.get("q") ?? "");
  const q = value.trim();
  const { isQuestion } = readQuestion(q);
  const remote = useAsked(q, isQuestion);
  const found = useResults(q, notes);
  const wanted = params.get("open");
  const open = wanted ?? firstOf(q, isQuestion, found);
  const answer = isQuestion && <FindAnswer q={q} remote={remote} />;
  const item = open ? <OpenResult path={open} /> : <NoResultYet q={q}>{answer}</NoResultYet>;

  function search(next: string) {
    setValue(next);
    go(findHref(next), true);
  }

  function pick(path: string) {
    void rememberSearch(q);
    go(findHref(value, path), split && wanted !== null);
  }

  const list = (
    <>
      <PageHeader title={copy.nav.search} action={<AskButton />} />
      <FindBox value={value} onSearch={search} />
      <div className={styles.listGap} aria-live="polite">
        {!split && answer}
        {q ? (
          <Results q={q} found={found} open={wanted ?? undefined} onPick={pick} />
        ) : (
          <RecentChips onPick={search} />
        )}
      </div>
    </>
  );

  return (
    <DesktopSplit
      title={copy.nav.search}
      list={list}
      item={item}
      itemKey={open ?? q}
      itemLabel={DESKTOP_WORDS.result}
      picked={wanted !== null}
    />
  );
}
