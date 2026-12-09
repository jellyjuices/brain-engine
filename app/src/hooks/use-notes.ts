import type { StoredNote } from "@/lib/notes/model.ts";
import { useLiveState } from "./use-live-state.ts";

export function useNotes(): StoredNote[] | null {
  return useLiveState().notes;
}
