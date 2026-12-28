import { NotesEmptyState } from "@/components/empty-state/notes-empty-state.tsx";
import type { StoredNote } from "@/lib/notes/model.ts";
import type { RemoteSearch } from "@/lib/notes/server-search.ts";
import type { NotesState } from "@/lib/sync/notes-state.ts";
import type { ReactNode } from "react";
import { FindResults } from "./find-results.tsx";
import { TagResults } from "./tag-results.tsx";
import { isTagSearch } from "@/lib/notes/tag-find.ts";

export interface FindOutcomeProps {
  q: string;
  notes: StoredNote[] | null;
  state: NotesState;
  remote: RemoteSearch | null;
  onRetry: () => void;
  generated?: ReactNode;
  helperOff?: boolean;
}

export function FindOutcome({ notes, state, onRetry, ...results }: FindOutcomeProps) {
  if (!notes) return <NotesEmptyState state="loading" onRetry={onRetry} />;
  if (state !== "ready") return <NotesEmptyState state={state} onRetry={onRetry} />;
  if (isTagSearch(results.q)) return <TagResults q={results.q} notes={notes} />;
  return <FindResults notes={notes} {...results} />;
}
