import type { Priority } from "../line/index.ts";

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

export interface GoalWin {
  date?: string;
  text: string;
  kind: "target" | "todo";
  path: string;
  goal: string;
}

export interface GoalRef {
  path: string;
  title: string;
  status: string;
  percent: number;
  done: number;
  total: number;
  areas: string[];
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

export interface GoalSummary extends GoalRef {
  recent: number;
  next?: GoalStep;
  lead?: string;
  subgoals: GoalRef[];
  decisions: DecisionRef[];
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
  when?: string;
  hash?: string;
  statuses?: string[];
  parent?: string;
  targets: GoalTarget[];
  toward: GoalStep[];
  wins: GoalWin[];
  history: GoalHistoryEntry[];
  notes: string;
}
