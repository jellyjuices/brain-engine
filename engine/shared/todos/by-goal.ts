import { extractLinks } from "../links/index.ts";
import type { ReadLoop } from "./loops.ts";

export interface GoalNote {
  path: string;
  title: string;
  active: boolean;
}

export const linkLabel = (link: string): string => /\[([^\]]+)\]/.exec(link)?.[1] ?? link;

export function activeGoalsOf(
  goals: GoalNote[],
): (todo: Pick<ReadLoop, "path" | "toward">) => string[] {
  const known = new Map(goals.map((g) => [g.path, g]));
  const nameOf = (goal: GoalNote | undefined) => (goal?.active ? [goal.title] : []);
  return ({ path, toward = [] }) => {
    const linked = toward.flatMap((link) => {
      const goal = extractLinks(path, link).map((to) => known.get(to))[0];
      return goal ? nameOf(goal) : [linkLabel(link)];
    });
    return [...new Set([...nameOf(known.get(path)), ...linked])];
  };
}
