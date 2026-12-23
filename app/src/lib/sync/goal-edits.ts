import { isDay, isGoalState, isoDay, rowWords } from "@shared/todos/index.ts";
import type { GoalHistoryEntry, GoalStep, GoalTarget, GoalView } from "@shared/todos/index.ts";
import { nextDue } from "@shared/line/index.ts";
import { todoRef } from "@/lib/notes/todos.ts";
import type { TargetRequest } from "@/lib/notes/target-draft.ts";
import type {
  CrossOffPayload,
  GoalFieldsPayload,
  GoalTiePayload,
  GoalTodoPayload,
} from "./goal-writes.ts";
import type { OutboxItem } from "./outbox.ts";
import type { MovePayload, RefPayload } from "./write-payloads.ts";

type Edit = (goal: GoalView, payload: never, day: string) => GoalView;
type SaveRequest = Exclude<TargetRequest, { remove: true }>;

const KEEP = 50;
const OTHER_SIDE = { related: "related", blockedBy: "blocking", blocking: "blockedBy" } as const;

function swapFirst<T>(all: T[], found: (one: T) => boolean, next: (one: T) => T[]): T[] {
  const at = all.findIndex(found);
  return at === -1 ? all : [...all.slice(0, at), ...next(all[at]!), ...all.slice(at + 1)];
}

function isOpenTarget(path: string, text: string) {
  return (target: GoalTarget) => !target.done && target.path === path && target.text === text;
}

function tickedRow(target: GoalTarget, text: string, day: string): GoalTarget {
  const rows = swapFirst(
    target.rows,
    (row) => !row.done && row.text === text,
    (row) => [{ ...row, done: true, doneAt: day }],
  );
  return { ...target, rows };
}

function crossOff(goal: GoalView, { path, text, row }: CrossOffPayload, day: string): GoalView {
  if (!goal.targets.some(isOpenTarget(path, text))) return goal;
  const entry: GoalHistoryEntry =
    row === undefined
      ? { date: day, text, kind: "target" }
      : { date: day, text: rowWords(text, row), kind: "row" };
  return {
    ...goal,
    targets: swapFirst(goal.targets, isOpenTarget(path, text), (target) => [
      row === undefined ? { ...target, done: true, doneAt: day } : tickedRow(target, row, day),
    ]),
    history: [entry, ...goal.history],
    ...(row === undefined && {
      wins: [{ date: day, text, kind: "target", path, goal: path }, ...goal.wins],
    }),
  };
}

function savedTarget(request: SaveRequest, old?: GoalTarget): GoalTarget {
  const { path, text } = request;
  const open = request.rows.map((row) => ({ text: row.text, done: false }));
  const ticked = old?.rows.filter((row) => row.done) ?? [];
  return { ...old, path, goal: path, text, done: false, rows: [...ticked, ...open] };
}

function targetsAfter(targets: GoalTarget[], request: TargetRequest): GoalTarget[] {
  const { path } = request;
  if ("remove" in request) return swapFirst(targets, isOpenTarget(path, request.was), () => []);
  const { text, was } = request;
  if (was !== undefined)
    return swapFirst(targets, isOpenTarget(path, was), (old) => [savedTarget(request, old)]);
  return targets.some(isOpenTarget(path, text)) ? targets : [...targets, savedTarget(request)];
}

function saveTarget(goal: GoalView, request: TargetRequest): GoalView {
  const isOldForm = !("rows" in request) && !("remove" in request);
  if (isOldForm) return goal;
  return { ...goal, targets: targetsAfter(goal.targets, request) };
}

function addTodo(goal: GoalView, { text, into }: GoalTodoPayload): GoalView {
  const ref = todoRef(into, text);
  if (goal.toward.some((step) => !step.done && step.ref === ref)) return goal;
  return { ...goal, toward: [...goal.toward, { text, done: false, path: into, goal: into, ref }] };
}

function changeFields(goal: GoalView, fields: GoalFieldsPayload, day: string): GoalView {
  const { path: _path, base: _base, was: _was, status, back, ...rest } = fields;
  if (!isGoalState(status)) return { ...goal, ...rest };
  const stopped = status === "done" || status === "archived" ? day : undefined;
  return { ...goal, ...rest, status, state: status, back, stopped };
}

function changeTie(goal: GoalView, { path, kind, ends }: GoalTiePayload): GoalView {
  const other = ends.find((end) => end.path !== goal.path);
  if (!other) return goal;
  const rest = goal.ties.filter((tie) => tie.path !== other.path);
  if (kind === "none") return { ...goal, ties: rest };
  const tie = { ...other, kind: goal.path === path ? kind : OTHER_SIDE[kind] };
  return { ...goal, ties: [...rest, tie].sort((a, b) => a.title.localeCompare(b.title)) };
}

function changeStep(goal: GoalView, ref: string, next: (step: GoalStep) => GoalStep[]): GoalView {
  return { ...goal, toward: swapFirst(goal.toward, (step) => step.ref === ref, next) };
}

function finishTodo(goal: GoalView, { ref }: RefPayload, day: string): GoalView {
  return changeStep(goal, ref, (step) => [
    step.every
      ? { ...step, due: nextDue(step.every, step.due ?? day, day) }
      : { ...step, done: true, doneAt: day },
  ]);
}

function moveTodo(goal: GoalView, { ref, when }: MovePayload, day: string): GoalView {
  const date = when === "today" ? day : when;
  const due = isDay(date) ? date : undefined;
  return changeStep(goal, ref, (step) => [{ ...step, due }]);
}

function dropTodo(goal: GoalView, { ref }: RefPayload): GoalView {
  return changeStep(goal, ref, () => []);
}

function reopenTodo(goal: GoalView, { ref }: RefPayload): GoalView {
  return changeStep(goal, ref, (step) => [{ ...step, done: false, doneAt: undefined }]);
}

const EDITS: Record<string, Edit> = {
  "cross-off": crossOff,
  targets: saveTarget,
  "goal-todo": addTodo,
  "goal-fields": changeFields,
  "goal-ties": changeTie,
  done: finishTodo,
  move: moveTodo,
  drop: dropTodo,
  reopen: reopenTodo,
};

const NAMES_GOAL = new Set(["cross-off", "targets", "goal-todo", "goal-fields", "goal-ties"]);

function isForGoal(item: OutboxItem, path: string): boolean {
  if (!NAMES_GOAL.has(item.kind)) return true;
  const named = item.payload as { path?: string; into?: string; to?: string };
  return (named.path ?? named.into) === path || named.to === path;
}

let fetches = 0;
let sent: { item: OutboxItem; fetches: number }[] = [];

export function rememberGoalEdit(item: OutboxItem): void {
  if (EDITS[item.kind]) sent = [...sent, { item, fetches }].slice(-KEEP);
}

export function beginGoalFetch(): number {
  return ++fetches;
}

export function endGoalFetch(began: number): void {
  sent = sent.filter((edit) => edit.fetches >= began);
}

export function withGoalEdits(goal: GoalView, waiting: OutboxItem[]): GoalView {
  const items = new Map([...sent.map((edit) => edit.item), ...waiting].map((i) => [i.id, i]));
  return [...items.values()]
    .filter((item) => isForGoal(item, goal.path))
    .reduce((view, item) => {
      const edit = EDITS[item.kind];
      return edit ? edit(view, item.payload as never, isoDay(new Date(item.created_at))) : view;
    }, goal);
}
