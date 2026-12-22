import type { KindName } from "@/lib/notes/kinds.ts";
import type { Priority } from "@shared/line/index.ts";

export type Approach = "G1" | "G2";
export type Start = "goals" | "goal" | "history" | "new";
export type Scenario = "full" | "back" | "one" | "none";
export type GoalPageView = "now" | "linked" | "history";

export interface LineItem {
  id: string;
  text: string;
}

export interface Line {
  id: string;
  name: string;
  rows: LineItem[];
}

export interface GoalTodo {
  id: string;
  text: string;
  due?: string;
  every?: string;
  priority?: Priority;
  done?: boolean;
}

export interface GoalPerson {
  name: string;
  note: string;
  lineId?: string;
}

export interface HistoryEntry {
  date: string;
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
  | { kind: "kept"; goalId: string; text: string; before: Goal }
  | { kind: "line"; goalId: string; line?: Line }
  | { kind: "options"; goalId: string }
  | { kind: "text"; field: TextFieldName; goalId?: string }
  | { kind: "actions" };
