import { goalListsOf, isoDay } from "@shared/todos/index.ts";
import type { GoalLists, GoalSummary } from "@shared/todos/index.ts";
import { changeFields } from "./goal-field-edits.ts";
import { TODO_EDITS } from "./goal-todo-edits.ts";
import type { GoalFieldsPayload, GoalOrderPayload } from "./goal-writes.ts";
import type { NoteDeletePayload } from "./note-delete-write.ts";
import type { OutboxItem } from "./outbox.ts";
import { sentEdits } from "./sent-edits.ts";

type ListEdit = (all: GoalSummary[], payload: never, day: string) => GoalSummary[];

function editFields(all: GoalSummary[], fields: GoalFieldsPayload, day: string) {
  return all.map((goal) => (goal.path === fields.path ? changeFields(goal, fields, day) : goal));
}

function deleteGoal(all: GoalSummary[], { path }: NoteDeletePayload) {
  return all.filter((goal) => goal.path !== path);
}

function orderGoals(all: GoalSummary[], { paths }: GoalOrderPayload) {
  return all.map((goal) => {
    const place = paths.indexOf(goal.path);
    if (place !== -1) return { ...goal, order: place + 1 };
    return goal.order === undefined ? goal : { ...goal, order: goal.order + paths.length };
  });
}

const LIST_EDITS: Record<string, ListEdit> = {
  "goal-fields": editFields,
  "note-delete": deleteGoal,
  "goal-order": orderGoals,
};

function editNext(goal: GoalSummary, { kind, payload }: OutboxItem, day: string): GoalSummary {
  const next = goal.next && TODO_EDITS[kind]?.([goal.next], payload as never, day)[0];
  if (next === goal.next) return goal;
  return { ...goal, next: next?.done ? undefined : next };
}

function edited(all: GoalSummary[], item: OutboxItem): GoalSummary[] {
  const day = isoDay(new Date(item.created_at));
  const edit = LIST_EDITS[item.kind];
  return edit
    ? edit(all, item.payload as never, day)
    : all.map((goal) => editNext(goal, item, day));
}

export const listEdits = sentEdits((kind) => kind in LIST_EDITS || kind in TODO_EDITS);

export function withGoalListEdits(lists: GoalLists, waiting: OutboxItem[]): GoalLists {
  const saved = [...lists.goals, ...lists.stopped];
  const all = listEdits.withWaiting(waiting).reduce(edited, saved);
  const isSame = all.length === saved.length && all.every((goal, i) => goal === saved[i]);
  return isSame ? lists : goalListsOf(all);
}
