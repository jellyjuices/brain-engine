import type { GoalTie, GoalTieKind } from "@shared/todos/index.ts";
import { copy } from "@/content/index.ts";
import { api, type ApiResult } from "./api.ts";
import { stillReads, type GoalFields, type SeenFields } from "./goal-patch.ts";
import { checkRefusal } from "./goal-saved.ts";
import { enqueue, isPermanent, registerHandler, type OutboxItem } from "./outbox.ts";
import { rememberRefusal } from "./refusal-words.ts";
import type { GoalRequest } from "@/lib/notes/goal-draft.ts";
import type { TargetRequest } from "@/lib/notes/target-draft.ts";

interface DeclineIdeaPayload {
  id: string;
}

export interface CrossOffPayload {
  path: string;
  text: string;
  row?: string;
}

export interface GoalTodoPayload {
  text: string;
  into: string;
}

export interface GoalOrderPayload {
  paths: string[];
}

interface TowardPayload {
  ref: string;
  toward: string;
}

export interface GoalFieldsPayload extends GoalFields {
  path: string;
  base: string;
  was?: SeenFields;
}

export type TieEnd = Omit<GoalTie, "kind">;

export interface GoalTiePayload {
  path: string;
  to: string;
  kind: GoalTieKind | "none";
  ends: [TieEnd, TieEnd];
}

function refusalText(status: number, error: string): string {
  return status === 409 || error.startsWith("No ") ? copy.goals.changedElsewhere : error;
}

async function sendGoalWrite(url: string, item: OutboxItem, body: unknown = item.payload) {
  const { path } = item.payload as { path: string };
  const { res } = await checkRefusal(item, path, await api(url, { body }));
  if (!res.ok && !res.offline && isPermanent(res.status))
    rememberRefusal(item.id, refusalText(res.status, res.error));
  return res;
}

function isConflict(res: ApiResult) {
  return !res.ok && !res.offline && res.status === 409;
}

async function sendFields(item: OutboxItem): Promise<ApiResult> {
  const { was, ...patch } = item.payload as GoalFieldsPayload;
  const first = await api("/api/goal-fields", { body: patch });
  const { res, goal } = await checkRefusal(item, patch.path, first);
  if (!isConflict(res) || !was || !goal || !stillReads(goal, was)) return res;
  return api("/api/goal-fields", { body: { ...patch, base: goal.hash ?? patch.base } });
}

export function registerGoalWrites() {
  registerHandler("goal", (item) => api("/api/notes", { body: item.payload as GoalRequest }));
  registerHandler("decline-idea", (item) =>
    api("/api/goal-ideas/decline", { body: item.payload as DeclineIdeaPayload }),
  );
  registerHandler("cross-off", (item) => sendGoalWrite("/api/cross-off", item));
  registerHandler("targets", (item) => sendGoalWrite("/api/targets", item));
  registerHandler("goal-ties", (item) => {
    const { path, to, kind } = item.payload as GoalTiePayload;
    return sendGoalWrite("/api/goal-ties", item, { path, to, kind });
  });
  registerHandler("goal-todo", (item) =>
    api("/api/add", {
      body: {
        ...(item.payload as GoalTodoPayload),
        client_id: item.id,
        created_at: item.created_at,
        kind: "todo",
      },
    }),
  );
  registerHandler("goal-order", (item) =>
    api("/api/goal-order", { body: item.payload as GoalOrderPayload }),
  );
  registerHandler("toward", (item) =>
    api("/api/edit-todo", { body: item.payload as TowardPayload }),
  );
  registerHandler("goal-fields", async (item) => {
    const res = await sendFields(item);
    if (!res.ok && !res.offline && res.status === 409) rememberRefusal(item.id, res.error);
    return res;
  });
}

export function queueGoal(request: GoalRequest) {
  return enqueue<GoalRequest>("goal", request);
}

export function queueDeclineIdea(payload: DeclineIdeaPayload) {
  return enqueue<DeclineIdeaPayload>("decline-idea", payload);
}

export function queueCrossOff(payload: CrossOffPayload) {
  return enqueue<CrossOffPayload>("cross-off", payload);
}

export function queueTargets(payload: TargetRequest) {
  return enqueue<TargetRequest>("targets", payload);
}

export function queueGoalTodo(payload: GoalTodoPayload) {
  return enqueue<GoalTodoPayload>("goal-todo", payload);
}

export function queueGoalOrder(payload: GoalOrderPayload) {
  return enqueue<GoalOrderPayload>("goal-order", payload);
}

export function queueGoalFields(payload: GoalFieldsPayload) {
  return enqueue<GoalFieldsPayload>("goal-fields", payload);
}

export function queueGoalTie(payload: GoalTiePayload) {
  return enqueue<GoalTiePayload>("goal-ties", payload);
}
