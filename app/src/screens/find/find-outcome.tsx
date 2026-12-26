import { NotesEmptyState } from "@/components/empty-state/notes-empty-state.tsx";
import type { StoredNote } from "@/lib/notes/model.ts";
import type { RemoteSearch } from "@/lib/notes/server-search.ts";
import type { NotesState } from "@/lib/sync/notes-state.ts";
import type { SyncResult } from "@/lib/sync/sync.ts";
import type { ReactNode } from "react";
import { FindResults } from "./find-results.tsx";
import { TagResults } from "./tag-results.tsx";
import { isTagSearch } from "@/lib/notes/tag-find.ts";

export interface FindOutcomeProps {
  q: string;
  notes: StoredNote[] | null;
  state: NotesState;
  remote: RemoteSearch | null;
  onRetry: () => Promise<SyncResult>;
  generated?: ReactNode;
}

export function FindOutcome({ q, notes, state, remote, onRetry, generated }: FindOutcomeProps) {
  if (!notes) return <NotesEmptyState state="loading" onRetry={onRetry} />;
  if (state !== "ready") return <NotesEmptyState state={state} onRetry={onRetry} />;
  if (isTagSearch(q)) return <TagResults q={q} notes={notes} />;
  return <FindResults q={q} notes={notes} remote={remote} generated={generated} />;
}
