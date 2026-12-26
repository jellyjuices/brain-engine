import type { StoredNote } from "@/lib/notes/model.ts";
import { notesState, type NotesState } from "@/lib/sync/notes-state.ts";
import { syncNow, type SyncResult } from "@/lib/sync/sync.ts";
import { useNotes } from "./use-notes.ts";
import { useSyncState } from "./use-sync-state.ts";

export function useNotesState(): {
  notes: StoredNote[] | null;
  state: NotesState;
  retry: () => Promise<SyncResult>;
} {
  const notes = useNotes();
  const sync = useSyncState();
  return {
    notes,
    state: notesState(notes && notes.length, sync),
    retry: () => syncNow({ full: true }),
  };
}
