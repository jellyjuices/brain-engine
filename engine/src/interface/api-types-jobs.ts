import type { GroupItem, HelperState } from "../../shared/groups/index.ts";

export type {
  GoalIdea,
  GoalIdeasResponse,
  Group,
  GroupItem,
  GroupSource,
  GroupState,
  GroupsResponse,
  HelperState,
  KeepResponse,
  QueueGroupsResponse,
} from "../../shared/groups/index.ts";

const JOB_KINDS = ["split", "enrich", "questions", "intake_summary", "pull"] as const;
export type JobKind = (typeof JOB_KINDS)[number];
export type JobState = "waiting" | "working" | "done" | "failed";

export interface JobResult {
  counts: Record<string, number>;
  paths: string[];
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
  url?: string;
  line?: string;
  refresh?: boolean;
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
