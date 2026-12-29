import {
  fieldsOf,
  formatTodoLine,
  newTodoLine,
  parseTodoLine,
  rollTodo,
  splitPriorityToken,
  tickTodo,
  updateTodo,
  type TodoLine,
} from "@shared/line/index.ts";
import { datedTodo, isDay, splitPrefix } from "@shared/todos/index.ts";
import type { GoalStep } from "@shared/todos/index.ts";
import { swapFirst } from "@/lib/notes/swap-first.ts";
import { todoRef } from "@/lib/notes/todos.ts";
import type { GoalTodoPayload } from "./goal-writes.ts";
import { todoPatch } from "./todo-edit.ts";
import type { MovePayload, RefPayload, TodoEditPayload } from "./write-payloads.ts";

type LineChange = (line: TodoLine) => TodoLine;
type TodoEdit = (steps: GoalStep[], payload: never, day: string) => GoalStep[];

function lineOf({ text, done, doneAt, due, every, priority }: GoalStep): TodoLine {
  return updateTodo({ done, text, tokens: [] }, { due, every, priority, doneAt });
}

function stepOf(line: TodoLine, at: Pick<GoalStep, "path" | "goal">): GoalStep {
  const saved = fieldsOf(parseTodoLine(formatTodoLine(line)) ?? line);
  const { text, done, doneAt, due, every, priority } = saved;
  const { path, goal } = at;
  return { text, done, doneAt, due, every, priority, path, goal, ref: todoRef(path, text) };
}

function isAt(ref: string, done: boolean) {
  return (step: GoalStep) => step.ref === ref && step.done === done;
}

function changeStep(steps: GoalStep[], ref: string, change: LineChange, done = false) {
  return swapFirst(steps, isAt(ref, done), (step) => [stepOf(change(lineOf(step)), step)]);
}

function finish(steps: GoalStep[], { ref }: RefPayload, day: string) {
  return changeStep(steps, ref, (line) => rollTodo(line, day) ?? tickTodo(line, day));
}

function move(steps: GoalStep[], { ref, when }: MovePayload, day: string) {
  const date = when === "today" ? day : when;
  const due = isDay(date) ? date : undefined;
  return changeStep(steps, ref, (line) => updateTodo(line, { due }));
}

function drop(steps: GoalStep[], { ref }: RefPayload) {
  return swapFirst(steps, isAt(ref, !steps.some(isAt(ref, false))), () => []);
}

function reopen(steps: GoalStep[], { ref }: RefPayload) {
  function open(line: TodoLine) {
    return updateTodo(line, { done: false, doneAt: undefined });
  }
  return changeStep(steps, ref, open, true);
}

function skip(steps: GoalStep[], { ref }: RefPayload, day: string) {
  return changeStep(steps, ref, (line) => rollTodo(line, day) ?? line);
}

function stopRepeat(steps: GoalStep[], { ref }: RefPayload) {
  return changeStep(steps, ref, (line) => updateTodo(line, { every: undefined }));
}

function edit(steps: GoalStep[], payload: TodoEditPayload, day: string) {
  const { ref, text, into } = payload;
  const done = text !== undefined && !steps.some(isAt(ref, false));
  function change(step: GoalStep) {
    if (into && step.path === step.goal && into !== step.goal) return [];
    const line = lineOf(step);
    const next = updateTodo(line, todoPatch(payload, day));
    return [stepOf(next.text ? next : line, { ...step, path: into ?? step.path })];
  }
  return swapFirst(steps, isAt(ref, done), change);
}

export const TODO_EDITS: Record<string, TodoEdit> = {
  done: finish,
  move,
  drop,
  reopen,
  skip,
  "stop-repeat": stopRepeat,
  "edit-todo": edit,
};

export function addTodo(steps: GoalStep[], { text, into }: GoalTodoPayload, day: string) {
  const { when = { kind: "date" as const }, text: words } = splitPrefix(text, day);
  const { text: bare, priority } = splitPriorityToken(words);
  const todo = datedTodo(bare, when, day);
  const line = todo && parseTodoLine(newTodoLine({ ...todo, priority }));
  if (!line) return steps;
  const step = stepOf(line, { path: into, goal: into });
  return steps.some(isAt(todoRef(into, step.text), false)) ? steps : [...steps, step];
}
