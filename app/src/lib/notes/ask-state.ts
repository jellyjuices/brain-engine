import type { Group } from "@shared/groups/index.ts";
import type { GroupsState } from "@/lib/sync/groups.ts";
import type { NoteJob, NoteJobs } from "@/lib/sync/note-jobs.ts";
import type { FileAsk } from "./file-results.ts";

export type AskState = "waits" | "reading" | "failed" | "ready" | "done";

export interface AskRow {
  ask: FileAsk;
  state: AskState;
  group?: Group;
  job?: NoteJob;
}

const GROUP_KIND: Partial<Record<FileAsk, Group["kind"]>> = { split: "split", enrich: "enrich" };
const JOB_KIND: Partial<Record<FileAsk, NoteJob["kind"]>> = { intake: "questions" };

function hasFound(g: Group): boolean {
  return !!g.items?.length || !!g.care;
}

function stateOf(g: Group | undefined, closed: boolean, helperOn: boolean): AskState {
  if (g && closed) return "done";
  if (g?.state === "ready") return hasFound(g) ? "ready" : "done";
  if (!helperOn) return "waits";
  return g?.state === "failed" ? "failed" : "reading";
}

function jobStateOf(job: NoteJob | undefined, helperOn: boolean): AskState {
  if (job?.state === "done") return "done";
  if (!helperOn) return "waits";
  return job?.state === "failed" ? "failed" : "reading";
}

export function askRow(
  { data, closed }: GroupsState,
  path: string,
  ask: FileAsk,
  noteJobs?: NoteJobs,
): AskRow {
  const helperOn = !!data && data.helper !== "off";
  const jobKind = JOB_KIND[ask];
  if (jobKind) {
    const job = noteJobs?.jobs.find((j) => j.kind === jobKind && j.note === path);
    return { ask, state: jobStateOf(job, helperOn), ...(job && { job }) };
  }
  const kind = GROUP_KIND[ask];
  const group = kind
    ? data?.groups.find((g) => g.kind === kind && g.source.note === path)
    : undefined;
  const state = stateOf(group, !!group && closed.has(group.id), helperOn);
  return { ask, state, ...(group && { group }) };
}
