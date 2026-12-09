import type { HelperState } from "@shared/groups/index.ts";
import { onLock } from "@/lib/lock/vault.ts";
import { api } from "./api.ts";

export interface NoteJob {
  id: string;
  kind: string;
  note: string;
  state: "waiting" | "working" | "done" | "failed";
  made: string;
}

export interface NoteJobs {
  helper: HelperState;
  jobs: NoteJob[];
}

let byNote: ReadonlyMap<string, NoteJobs> = new Map();
const listeners = new Set<() => void>();

function publish(next: ReadonlyMap<string, NoteJobs>) {
  byNote = next;
  listeners.forEach((fn) => fn());
}

export function onNoteJobsChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function noteJobsOf(path: string): NoteJobs | undefined {
  return byNote.get(path);
}

export function resetNoteJobs() {
  publish(new Map());
}
onLock(resetNoteJobs);

function isJobs(data: unknown): data is NoteJobs {
  const d = data as Partial<NoteJobs> | null;
  return !!d && typeof d.helper === "string" && Array.isArray(d.jobs);
}

export async function loadNoteJobs(path: string): Promise<NoteJobs | undefined> {
  const res = await api<NoteJobs>(`/api/jobs?note=${encodeURIComponent(path)}`);
  if (!res.ok || !isJobs(res.data)) return noteJobsOf(path);
  const next = { helper: res.data.helper, jobs: res.data.jobs };
  publish(new Map([...byNote, [path, next]]));
  return next;
}
