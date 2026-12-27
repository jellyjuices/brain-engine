export type HelperState = "on" | "off" | "busy" | "not answering";
export type GroupItemKind = "todo" | "fact" | "note" | "question" | "goal_idea";
export type GroupState = "waiting" | "working" | "ready" | "failed";

export interface GroupItem {
  id: string;
  kind: GroupItemKind;
  text: string;
  into?: string;
  new?: NewSubject;
  subject?: string;
  when?: string;
  about?: string;
  toward?: string;
  goal?: string;
  check: boolean;
  from: string;
  repeat?: string;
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
  kind: "split" | "enrich" | "intake_summary";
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
  older?: number;
}

export interface NewSubject {
  type: string;
  name: string;
}

export interface KeepRequest {
  id: string;
  run: number;
  keep: string[];
  into: Record<string, string>;
  new?: Record<string, NewSubject>;
  toward?: Record<string, string>;
}

export interface KeepResponse {
  group: string;
  kept: number;
  goal_ideas: string[];
  undo_id?: string;
}

export interface GoalIdea {
  id: string;
  text: string;
  note: string;
  at: string;
}

export interface GoalIdeasResponse {
  ideas: GoalIdea[];
}

export interface QueueGroupsResponse {
  helper: "on" | "off";
  queued: number;
}
