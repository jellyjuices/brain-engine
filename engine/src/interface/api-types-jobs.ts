export const JOB_KINDS = ["split", "enrich", "questions", "intake_summary"] as const;
export type JobKind = (typeof JOB_KINDS)[number];
export type JobState = "waiting" | "working" | "done" | "failed";
export type HelperState = "on" | "off" | "not answering";
export type GroupItemKind = "todo" | "fact" | "note" | "goal_idea";
export type GroupState = "waiting" | "working" | "ready" | "failed";

export interface JobResult {
  counts: Record<string, number>;
  paths: string[];
}

export interface GroupItem {
  id: string;
  kind: GroupItemKind;
  text: string;
  into?: string;
  subject?: string;
  when?: string;
  about?: string;
  check: boolean;
  from: string;
}

export interface Job {
  id: string;
  kind: JobKind;
  note: string;
  state: JobState;
  tries: number;
  made: string;
  started?: string;
  finished?: string;
  reason?: string;
  undo_id?: string;
  by?: string;
  result?: JobResult;
  session?: string;
  answer?: string;
  items?: GroupItem[];
  care?: boolean;
  closed?: string;
  goal_ideas?: string[];
}

export interface JobsResponse {
  helper: HelperState;
  jobs: Job[];
}

export interface JobResponse {
  job: Job;
}

export interface WarmResponse {
  helper: "on" | "off";
}

export interface GroupSource {
  note: string;
  title: string;
  lens?: string;
  question?: string;
  line?: string;
}

export interface Group {
  id: string;
  kind: "split" | "intake_summary";
  source: GroupSource;
  state: GroupState;
  run: number;
  made: string;
  reason?: string;
  by?: string;
  care?: boolean;
  items?: GroupItem[];
}

export interface GroupsResponse {
  helper: HelperState;
  groups: Group[];
}

export interface KeepResponse {
  group: string;
  kept: number;
  goal_ideas: string[];
  undo_id?: string;
}

export interface QueueGroupsResponse {
  helper: "on" | "off";
  queued: number;
}
