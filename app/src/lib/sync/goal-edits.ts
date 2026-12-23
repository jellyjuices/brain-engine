import { isoDay, rowWords } from "@shared/todos/index.ts";
import type { GoalHistoryEntry, GoalTarget, GoalView } from "@shared/todos/index.ts";
import { swapFirst } from "@/lib/notes/swap-first.ts";
import type { TargetRequest } from "@/lib/notes/target-draft.ts";
import { changeFields } from "./goal-field-edits.ts";
import { listEdits } from "./goal-list-edits.ts";
import { addTodo, TODO_EDITS } from "./goal-todo-edits.ts";
import type { CrossOffPayload, GoalTiePayload, GoalTodoPayload } from "./goal-writes.ts";
import type { OutboxItem } from "./outbox.ts";
import { sentEdits } from "./sent-edits.ts";

type Edit = (goal: GoalView, payload: never, day: string) => GoalView;
type SaveRequest = Exclude<TargetRequest, { remove: true }>;

const OTHER_SIDE = { related: "related", blockedBy: "blocking", blocking: "blockedBy" } as const;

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
  return { ...goal, targets: targetsAfter(goal.targets, request) };
}

function addGoalTodo(goal: GoalView, payload: GoalTodoPayload, day: string): GoalView {
  return { ...goal, toward: addTodo(goal.toward, payload, day) };
}

function changeTie(goal: GoalView, { path, kind, ends }: GoalTiePayload): GoalView {
  const other = ends.find((end) => end.path !== goal.path);
  if (!other) return goal;
  const rest = goal.ties.filter((tie) => tie.path !== other.path);
  if (kind === "none") return { ...goal, ties: rest };
  const tie = { ...other, kind: goal.path === path ? kind : OTHER_SIDE[kind] };
  return { ...goal, ties: [...rest, tie].sort((a, b) => a.title.localeCompare(b.title)) };
}

const EDITS: Record<string, Edit> = {
  "cross-off": crossOff,
  targets: saveTarget,
  "goal-todo": addGoalTodo,
  "goal-fields": changeFields,
  "goal-ties": changeTie,
};

function isForGoal(item: OutboxItem, path: string): boolean {
  if (!EDITS[item.kind]) return true;
  const named = item.payload as { path?: string; into?: string; to?: string };
  return (named.path ?? named.into) === path || named.to === path;
}

function edited(goal: GoalView, item: OutboxItem): GoalView {
  const day = isoDay(new Date(item.created_at));
  const payload = item.payload as never;
  const edit = EDITS[item.kind];
  if (edit) return edit(goal, payload, day);
  return { ...goal, toward: TODO_EDITS[item.kind]?.(goal.toward, payload, day) ?? goal.toward };
}

const pageEdits = sentEdits((kind) => kind in EDITS || kind in TODO_EDITS);

export function rememberGoalEdit(item: OutboxItem): void {
  pageEdits.remember(item);
  listEdits.remember(item);
}

export function forgetGoalEdit(id: string): void {
  pageEdits.forget(id);
  listEdits.forget(id);
}

export function beginGoalFetch(): number {
  return pageEdits.begin();
}

export function endGoalFetch(began: number): void {
  pageEdits.end(began);
}

export function withGoalEdits(goal: GoalView, waiting: OutboxItem[]): GoalView {
  return pageEdits
    .withWaiting(waiting)
    .filter((item) => isForGoal(item, goal.path))
    .reduce(edited, goal);
}
