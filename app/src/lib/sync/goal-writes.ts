import { api } from "./api.ts";
import { enqueue, registerHandler } from "./outbox.ts";
import { rememberRefusal } from "./refusal-words.ts";
import type { GoalRequest } from "@/lib/notes/goal-draft.ts";

interface DeclineIdeaPayload {
  id: string;
}

interface CrossOffPayload {
  path: string;
  text: string;
}

interface TargetsPayload {
  path: string;
  texts: string[];
}

interface GoalTodoPayload {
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
  areas?: string[];
  notes?: string;
}

export function registerGoalWrites() {
  registerHandler("goal", (item) => api("/api/notes", { body: item.payload as GoalRequest }));
  registerHandler("decline-idea", (item) =>
    api("/api/goal-ideas/decline", { body: item.payload as DeclineIdeaPayload }),
  );
  registerHandler("cross-off", (item) =>
    api("/api/cross-off", { body: item.payload as CrossOffPayload }),
  );
  registerHandler("targets", (item) =>
    api("/api/targets", { body: item.payload as TargetsPayload }),
  );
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

export function queueTargets(payload: TargetsPayload) {
  return enqueue<TargetsPayload>("targets", payload);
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
