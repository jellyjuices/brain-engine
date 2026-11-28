import type { GoalSummary, GoalView } from "@shared/todos/index.ts";
import { type GoalChip, goalSummariesOf, isGoalView } from "@/lib/notes/goals.ts";
import { api } from "./api.ts";
import { failed, type Loaded } from "./loaded.ts";

function goalUrl(path: string) {
  return `/api/goals/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export async function fetchGoal(path: string): Promise<Loaded<GoalView>> {
  const res = await api(goalUrl(path));
  if (res.ok) return isGoalView(res.data) ? { kind: "ready", data: res.data } : { kind: "error" };
  return failed(res);
}

export async function fetchNoteGoals(path: string): Promise<Loaded<GoalChip[]>> {
  const res = await api<{ goals?: GoalChip[] }>(`/api/note-goals?path=${encodeURIComponent(path)}`);
  if (!res.ok) return failed(res);
  return Array.isArray(res.data.goals)
    ? { kind: "ready", data: res.data.goals }
    : { kind: "error" };
}

export async function fetchGoals(): Promise<Loaded<GoalSummary[]>> {
  const res = await api("/api/goals");
  if (!res.ok) return failed(res);
  const goals = goalSummariesOf(res.data);
  return goals ? { kind: "ready", data: goals } : { kind: "error" };
}
