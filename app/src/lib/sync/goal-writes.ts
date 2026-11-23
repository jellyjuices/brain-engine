import { api } from "./api.ts";
import { enqueue, registerHandler } from "./outbox.ts";
import type { GoalRequest } from "@/lib/notes/goal-draft.ts";

interface CrossOffPayload {
  path: string;
  text: string;
}

interface TargetsPayload {
  path: string;
  texts: string[];
}

interface TowardPayload {
  ref: string;
  toward: string;
}

export function registerGoalWrites() {
  registerHandler("goal", (item) => api("/api/notes", { body: item.payload as GoalRequest }));
  registerHandler("cross-off", (item) =>
    api("/api/cross-off", { body: item.payload as CrossOffPayload }),
  );
  registerHandler("targets", (item) =>
    api("/api/targets", { body: item.payload as TargetsPayload }),
  );
  registerHandler("toward", (item) =>
    api("/api/edit-todo", { body: item.payload as TowardPayload }),
  );
}

export function queueGoal(request: GoalRequest) {
  return enqueue<GoalRequest>("goal", request);
}

export function queueCrossOff(payload: CrossOffPayload) {
  return enqueue<CrossOffPayload>("cross-off", payload);
}

export function queueTargets(payload: TargetsPayload) {
  return enqueue<TargetsPayload>("targets", payload);
}

export function queueToward(payload: TowardPayload) {
  return enqueue<TowardPayload>("toward", payload);
}
