import type { KindName } from "@/lib/notes/kinds.ts";

export type Approach = "G1" | "G2";
export type Start = "goals" | "goal" | "history" | "new";
export type Scenario = "full" | "back" | "one" | "none";
export type GoalPageView = "now" | "linked" | "history";

interface LineBase {
  id: string;
  name: string;
  note?: string;
}

interface Lift {
  weight: number;
  reps: number;
}

export interface StepLine extends LineBase {
  kind: "step";
  now?: Lift;
  next?: Lift;
}

export interface MovingLine extends LineBase {
  kind: "moving";
  unit: string;
  now: number;
  next?: number;
  before?: { value: number; date: string };
}

export interface CountLine extends LineBase {
  kind: "count" | "rate";
  unit: string;
  done: number;
  total: number;
  by?: string;
}

export interface PeriodLine extends LineBase {
  kind: "period";
  from: string;
  until?: string;
}

export interface OnceLine extends LineBase {
  kind: "see" | "act";
}

export type Line = StepLine | MovingLine | CountLine | PeriodLine | OnceLine;
export type LineKind = Line["kind"];

export interface GoalTodo {
  id: string;
  text: string;
  when?: string;
  repeats?: boolean;
  inToday?: boolean;
  done?: boolean;
}

export interface GoalPerson {
  name: string;
  note: string;
  lineId?: string;
}

export interface HistoryEntry {
  date: string;
  kind: "hit" | "look back" | "done";
  text: string;
  words?: string;
}

export interface GoalStop {
  kind: "paused" | "done" | "archived";
  date: string;
}

export interface Goal {
  id: string;
  title: string;
  areas: string[];
  why?: string;
  date?: string;
  moved: string;
  lines: Line[];
  todos: GoalTodo[];
  people?: GoalPerson[];
  notes?: { kind: KindName; label: string; title: string }[];
  history: HistoryEntry[];
  stop?: GoalStop;
  isBack?: boolean;
}

export type TieWord = "related" | "blockedBy" | "blocking";

export interface Tie {
  from: string;
  to: string;
  blocks: boolean;
}

export type Place =
  { name: "goals" } | { name: "stopped" } | { name: "goal"; id: string; view: GoalPageView };

export type TextFieldName = "goal" | "why" | "todo";

export type SheetAsk =
  | { kind: "hit"; goalId: string; line: Line }
  | { kind: "options"; goalId: string }
  | { kind: "mark"; goalId: string }
  | { kind: "text"; field: TextFieldName; goalId?: string }
  | { kind: "actions" };
