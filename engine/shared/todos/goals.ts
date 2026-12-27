import type { Priority } from "../line/index.ts";
import type { GoalState } from "./goal-state.ts";

export interface GoalStep {
  text: string;
  done: boolean;
  doneAt?: string;
  due?: string;
  every?: string;
  priority?: Priority;
  path: string;
  goal: string;
  ref?: string;
}

export interface GoalRow {
  text: string;
  done: boolean;
  doneAt?: string;
}

export interface GoalTarget extends GoalStep {
  rows: GoalRow[];
}

export interface GoalHistoryEntry {
  date: string;
  text: string;
  kind: "target" | "row" | "win";
}

export interface DecisionRef {
  path: string;
  title: string;
  status: string;
  decide_by?: string;
}

export interface GoalLink {
  path: string;
  title: string;
  type?: string;
  role?: string;
}

export type GoalTieKind = "related" | "blockedBy" | "blocking";

export interface GoalTie {
  path: string;
  title: string;
  areas: string[];
  kind: GoalTieKind;
  role?: string;
}

export interface GoalStops {
  state: GoalState;
  back?: string;
  stopped?: string;
  backToday: boolean;
  when?: string;
}

export interface GoalSummary extends GoalStops {
  path: string;
  title: string;
  status: string;
  areas: string[];
  order?: number;
  lastTick?: string;
  next?: GoalStep;
  description?: string;
  decisions: DecisionRef[];
}

export interface GoalLists {
  goals: GoalSummary[];
  stopped: GoalSummary[];
}

export interface GoalLinks {
  projects: GoalLink[];
  people: GoalLink[];
  groups: GoalLink[];
  topics: GoalLink[];
  related: GoalLink[];
}

export interface GoalView extends GoalSummary, GoalLinks {
  description: string;
  why: string;
  hash?: string;
  statuses?: string[];
  ties: GoalTie[];
  targets: GoalTarget[];
  toward: GoalStep[];
  history: GoalHistoryEntry[];
  notes: string;
}
