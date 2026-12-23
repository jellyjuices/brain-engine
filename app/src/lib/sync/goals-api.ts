import type { GoalSummary, GoalView } from "@shared/todos/index.ts";
import { type GoalChip, goalSummariesOf, isGoalView } from "@/lib/notes/goals.ts";
import { getMeta, setMeta } from "@/lib/storage/store.ts";
import { META } from "@/lib/storage/keys.ts";
import { api } from "./api.ts";
import { beginGoalFetch, endGoalFetch } from "./goal-edits.ts";
import { failed, type Loaded } from "./loaded.ts";

export function goalUrl(path: string) {
  return `/api/goals/${path.split("/").map(encodeURIComponent).join("/")}`;
}

async function keptOr<T>(
  key: string,
  res: { offline: boolean; status?: number },
  valid: (data: unknown) => data is T,
): Promise<Loaded<T>> {
  if (res.offline) {
    const kept = await getMeta<unknown>(key).catch(() => undefined);
    if (valid(kept)) return { kind: "ready", data: kept };
  }
  return failed(res);
}

async function keep<T>(key: string, data: T): Promise<Loaded<T>> {
  await setMeta(key, data).catch(() => undefined);
  return { kind: "ready", data };
}

export async function fetchGoal(path: string): Promise<Loaded<GoalView>> {
  const key = META.goal + path;
  const began = beginGoalFetch();
  const res = await api(goalUrl(path));
  if (!res.ok) return keptOr(key, res, isGoalView);
  if (!isGoalView(res.data)) return { kind: "error" };
  const kept = await keep(key, res.data);
  endGoalFetch(began);
  return kept;
}

export async function fetchNoteGoals(path: string): Promise<Loaded<GoalChip[]>> {
  const res = await api<{ goals?: GoalChip[] }>(`/api/note-goals?path=${encodeURIComponent(path)}`);
  if (!res.ok) return failed(res);
  return Array.isArray(res.data.goals)
    ? { kind: "ready", data: res.data.goals }
    : { kind: "error" };
}

function isSummaries(data: unknown): data is GoalSummary[] {
  return Array.isArray(data) && goalSummariesOf({ goals: data })?.length === data.length;
}

export async function fetchGoals(): Promise<Loaded<GoalSummary[]>> {
  const res = await api("/api/goals");
  if (!res.ok) return keptOr(META.goals, res, isSummaries);
  const goals = goalSummariesOf(res.data);
  return goals ? keep(META.goals, goals) : { kind: "error" };
}
