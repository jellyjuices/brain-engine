import { phoneMark } from "../../capture/pull.ts";
import { ref as refOf } from "../../todos/day-list.ts";
import { towardGoal } from "../../todos/goal-targets.ts";
import { type PriorityLevel, priorityTodo } from "../../todos/priority.ts";
import { editTodoText } from "../../todos/reopen.ts";
import { savedBefore, type SavedTodo, saveTodo, type TodoEdit } from "../../todos/save-todo.ts";
import { HttpError } from "../server-auth.ts";
import { afterWrite, asUserError, type Ctx, existingNote, safeNotePath, text } from "../server-context.ts";
import { goalPath } from "./goals.ts";

function priorityOf(raw: unknown): PriorityLevel {
  const level = text(raw, "priority")!;
  if (level !== "high" && level !== "normal" && level !== "low") throw new HttpError(400, `"priority" must be high, normal or low.`);
  return level;
}

function homeOf(root: string, raw: unknown): string {
  const path = safeNotePath(text(raw, "into")!, true);
  existingNote(root, path);
  return path;
}

function editOf({ root, body }: Ctx): TodoEdit {
  const edit: TodoEdit = {
    ...(body.priority !== undefined && { priority: priorityOf(body.priority) }),
    ...(body.toward !== undefined && { toward: goalPath(root, body.toward, "toward") }),
    ...(body.when !== undefined && { when: text(body.when, "when")! }),
    ...(body.into !== undefined && { into: homeOf(root, body.into) }),
  };
  return body.text === undefined && Object.keys(edit).length ? edit : { ...edit, text: text(body.text, "text")! };
}

function write(root: string, ref: string, edit: TodoEdit, tag: string | undefined): SavedTodo {
  if (tag || Object.keys(edit).length > 1) return saveTodo(root, ref, edit, tag);
  if (edit.priority) return priorityTodo(root, ref, edit.priority);
  if (edit.toward) return towardGoal(root, ref, edit.toward);
  return edit.text ? editTodoText(root, ref, edit.text) : saveTodo(root, ref, edit);
}

function saveOnce(c: Ctx, ref: string): SavedTodo {
  const clientId = text(c.body.client_id, "client_id", false);
  const tag = clientId && phoneMark(clientId);
  const before = tag && savedBefore(c.root, tag);
  if (before) return before;
  const edit = editOf(c);
  return afterWrite(c.root, () => asUserError(() => write(c.root, ref, edit, tag)));
}

export function editTodoRoute(c: Ctx): SavedTodo & { ref: string } {
  const saved = saveOnce(c, text(c.body.ref, "ref")!);
  return { ...saved, ref: refOf(saved.path, saved.text) };
}
