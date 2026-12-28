import type { AnswerCard, FeedVector, FindHit, Meaning } from "../core/search.ts";
import type { Issue } from "../core/schema.ts";
import type { Relation } from "../../shared/relations/index.ts";
import type { Card } from "../reports/card.ts";
import type { DecisionView } from "../reports/decisions.ts";
import type { GoalChip } from "../reports/note-goals.ts";
import type { GoalSummary, GoalView, TodoView } from "../../shared/todos/index.ts";
import type { SortHow } from "../../shared/sort/index.ts";
import type { Group } from "./api-types-jobs.ts";
import type { Loop } from "../todos/todos.ts";
import type { fullNoteJson, noteJson } from "./server-context.ts";

export type Caller = "owner" | "agent";

export interface CheckIssue {
  path: string;
  level: Issue["level"];
  message: string;
}

export interface WriteResult {
  check?: CheckIssue[];
}

export interface AddRequest {
  client_id: string;
  text: string;
  created_at?: string;
  into?: string;
  about?: string[] | string;
  people?: string[];
  tags?: string[];
  by?: string;
  draft_id?: string;
  when?: string;
  kind?: "todo" | "journal" | "fact" | "feeling";
  title?: string;
  priority?: "high" | "low";
  from?: string;
}

export interface AddResponse extends WriteResult {
  saved: "filed" | "inbox" | "journal" | "skipped";
  path?: string;
  title?: string;
  client_id: string;
  job?: string;
  care?: true;
}

export interface DoneRequest {
  ref: string;
  happened?: string;
  follow_up?: string;
}

export interface MoveRequest {
  ref: string;
  when: string;
  who?: string;
  what?: string;
}

export interface DeleteTodoRequest {
  ref: string;
  why?: string;
}

export interface SortBitRequest {
  into: string;
  when: string;
  text?: string;
  with?: string[];
  re?: string[];
  kind?: "to-do" | "fact" | "feeling" | "decision";
  about?: string;
}

export interface SortRequest {
  path: string;
  into?: string;
  when?: string;
  bits?: SortBitRequest[];
  done?: boolean;
  happened?: string;
  more?: boolean;
  draft_id?: string;
}

export interface SortResponse extends WriteResult {
  into: string;
  filed: string[];
  deleted?: string;
  kept?: string;
}

export interface UnsortedGuess {
  into: string;
  how: SortHow;
  sure: boolean;
}

export interface UnsortedItem {
  path: string;
  created?: string;
  text: string;
  kind: "capture" | "journal" | "answer";
  title?: string;
  group?: Group;
  guess?: UnsortedGuess;
}

export interface UnsortedResponse {
  count: number;
  items: UnsortedItem[];
}

export interface FindResponse {
  card?: Card;
  answer: AnswerCard | null;
  meaning: Meaning;
  hits: FindHit[];
}

export interface NotesSinceResponse {
  now: string;
  notes: ReturnType<typeof noteJson>[];
  model: string;
  vectors: FeedVector[];
}

export interface TodoRow extends Loop {
  ref: string;
}

export interface TodosResponse {
  view: TodoView;
  date: string;
  items: TodoRow[];
}

export interface GoalsResponse {
  goals: GoalSummary[];
}

export interface NoteGoalsResponse {
  path: string;
  goals: GoalChip[];
}

export type GoalResponse = GoalView;
export type DecisionResponse = DecisionView;

export type NoteResponse = ReturnType<typeof fullNoteJson>;

export type ForcePushResponse = NoteResponse & { replaced: boolean };

export interface MadeResponse extends WriteResult {
  path: string;
  created: boolean;
}

export interface DeleteNoteResponse extends WriteResult {
  links: number;
  path: string;
  archived: string;
}

export interface RelationsResponse {
  path: string;
  out: Relation[];
  in: Relation[];
}

export interface AddRelationRequest {
  from: string;
  to: string;
  role?: string;
  time?: string;
}

export interface AddRelationResponse extends WriteResult {
  from: string;
  to: string;
  line: string;
  created: boolean;
}

export interface LogRow {
  at: string;
  msg: string;
  id?: string;
  undoable: boolean;
}

export interface LogResponse {
  entries: LogRow[];
}

export type UpdateStepId = "download" | "install" | "switch" | "migrate" | "restart" | "health" | "redeploy" | "tidy";

export type UpdateStepState = "waiting" | "working" | "done" | "failed" | "skipped";

export interface UpdateRun {
  version: string;
  from: string;
  state: "waiting" | "working" | "done" | "failed";
  made: string;
  finished?: string;
  reason?: string;
  steps: { id: UpdateStepId; state: UpdateStepState }[];
}

export interface UpdateResponse {
  current: string;
  latest: string | null;
  notes: string;
  checked: string | null;
  blocked: string | null;
  run: UpdateRun | null;
}

export * from "./api-types-flows.ts";
export * from "./api-types-sorted.ts";
