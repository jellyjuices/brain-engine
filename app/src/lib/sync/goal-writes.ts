import { copy } from "@/content/index.ts";
import { api } from "./api.ts";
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

interface GoalOrderPayload {
  paths: string[];
}

interface TowardPayload {
  ref: string;
  toward: string;
}

export interface GoalFieldsPayload {
  path: string;
  base: string;
  title?: string;
  description?: string;
  why?: string;
  when?: string;
  status?: string;
  back?: string;
  areas?: string[];
  notes?: string;
}

function refusalText(status: number, error: string): string {
  return status === 409 || error.startsWith("No ") ? copy.goals.changedElsewhere : error;
}

async function sendTargetWrite(url: string, item: OutboxItem) {
  const res = await api(url, { body: item.payload });
  if (!res.ok && !res.offline && isPermanent(res.status))
    rememberRefusal(item.id, refusalText(res.status, res.error));
  return res;
}

export function registerGoalWrites() {
  registerHandler("goal", (item) => api("/api/notes", { body: item.payload as GoalRequest }));
  registerHandler("decline-idea", (item) =>
    api("/api/goal-ideas/decline", { body: item.payload as DeclineIdeaPayload }),
  );
  registerHandler("cross-off", (item) => sendTargetWrite("/api/cross-off", item));
  registerHandler("targets", (item) => sendTargetWrite("/api/targets", item));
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
    const res = await api("/api/goal-fields", { body: item.payload as GoalFieldsPayload });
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

export function queueToward(payload: TowardPayload) {
  return enqueue<TowardPayload>("toward", payload);
}

export function queueGoalOrder(payload: GoalOrderPayload) {
  return enqueue<GoalOrderPayload>("goal-order", payload);
}

export function queueGoalFields(payload: GoalFieldsPayload) {
  return enqueue<GoalFieldsPayload>("goal-fields", payload);
}
