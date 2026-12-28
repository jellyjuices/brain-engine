import type { StoredNote } from "@/lib/notes/model.ts";
import type { NotesState } from "@/lib/sync/notes-state.ts";
import type { SyncResult } from "@/lib/sync/sync.ts";
import { FindAnswer } from "./find-answer.tsx";
import { FindOutcome } from "./find-outcome.tsx";
import { FindRows } from "./find-rows.tsx";
import { RecentChips } from "./recent-chips.tsx";
import type { FindResultsState } from "./use-find-results.ts";

export interface FindBodyProps {
  results: FindResultsState;
  notes: StoredNote[] | null;
  state: NotesState;
  onRetry: () => Promise<SyncResult>;
  onRecent: (q: string) => void;
}

export function FindBody({ results, notes, state, onRetry, onRecent }: FindBodyProps) {
  const { q, remote, isQuestion, isTag, shown, hrefOf, openPath } = results;
  if (!q) return <RecentChips onPick={onRecent} />;
  if (hrefOf && !!notes && state === "ready" && !isTag)
    return <FindRows q={q} rows={shown} openPath={openPath} hrefOf={hrefOf} />;
  const answer = !hrefOf && isQuestion ? <FindAnswer q={q} remote={remote} /> : undefined;
  return (
    <FindOutcome
      q={q}
      notes={notes}
      state={state}
      remote={remote}
      onRetry={onRetry}
      generated={answer}
      hrefOf={hrefOf}
      openPath={openPath}
    />
  );
}
