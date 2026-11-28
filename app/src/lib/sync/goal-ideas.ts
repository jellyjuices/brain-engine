import type { GoalIdea, GoalIdeasResponse } from "@shared/groups/index.ts";
import { api } from "./api.ts";

const hidden = new Set<string>();
const listeners = new Set<() => void>();

function announce() {
  listeners.forEach((fn) => fn());
}

export function onGoalIdeasChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function hideGoalIdea(id: string) {
  hidden.add(id);
  announce();
}

export function showGoalIdea(id: string) {
  hidden.delete(id);
  announce();
}

function isIdeas(data: unknown): data is GoalIdeasResponse {
  return Array.isArray((data as Partial<GoalIdeasResponse> | null)?.ideas);
}

export async function fetchGoalIdeas(): Promise<GoalIdea[]> {
  const res = await api("/api/goal-ideas");
  if (!res.ok || !isIdeas(res.data)) return [];
  return res.data.ideas.filter((idea) => !hidden.has(idea.id));
}
