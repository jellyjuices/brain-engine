import { useEffect, useSyncExternalStore } from "react";
import { loadNoteJobs, noteJobsOf, onNoteJobsChange, type NoteJobs } from "@/lib/sync/note-jobs.ts";

export function useNoteJobs(path: string, on: boolean): NoteJobs | undefined {
  const jobs = useSyncExternalStore(onNoteJobsChange, () => noteJobsOf(path));
  useEffect(() => {
    if (on) void loadNoteJobs(path);
  }, [path, on]);
  return jobs;
}
