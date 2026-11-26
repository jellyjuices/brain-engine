import { sectionRange } from "@shared/line/index.ts";
import type { GoalLink, GoalStep, GoalSummary, GoalView } from "@shared/todos/index.ts";
import type { TodoRef } from "@/lib/sync/local-edit.ts";
import type { Card } from "./card-types.ts";
import { extractLinks, isGoalPath, slugOf, type StoredNote } from "./model.ts";
import { makeTodo } from "./todos.ts";

const GOALS_HEADING = "# Goals";
const LINK_LISTS = ["projects", "people", "groups", "topics", "related"] as const;

function isSummary(data: unknown): data is GoalSummary {
  const g = data as Partial<GoalSummary> | null;
  return (
    typeof g?.path === "string" &&
    typeof g.title === "string" &&
    typeof g.percent === "number" &&
    Array.isArray(g.areas) &&
    Array.isArray(g.subgoals) &&
    Array.isArray(g.decisions)
  );
}

export function isGoalView(data: unknown): data is GoalView {
  const g = data as Partial<GoalView> | null;
  return (
    isSummary(data) &&
    Array.isArray(g?.targets) &&
    Array.isArray(g.toward) &&
    Array.isArray(g.wins) &&
    typeof g.notes === "string" &&
    LINK_LISTS.every((key) => Array.isArray(g[key]))
  );
}

export function goalSummariesOf(data: unknown): GoalSummary[] | null {
  const goals = (data as { goals?: unknown } | null)?.goals;
  return Array.isArray(goals) ? goals.filter(isSummary) : null;
}

export function goalTodosHref(path: string): string {
  return `/goal-todos/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export function openSteps(goal: GoalView): GoalStep[] {
  const next = goal.next;
  const open = goal.toward.filter((s) => !s.done);
  if (!next) return open;
  return open.filter((s) => s.path !== next.path || s.text !== next.text);
}

export function decisionLinks(goal: GoalSummary): GoalLink[] {
  return goal.decisions.map((d) => ({ path: d.path, title: d.title, type: "Decision" }));
}

export function titleAt(notes: StoredNote[] | null, path: string): string {
  return notes?.find((n) => n.path === path)?.title ?? slugOf(path);
}

export function stepTodo(step: GoalStep, subject: string): TodoRef | undefined {
  if (!step.ref) return undefined;
  const { text, path, ref, due, every } = step;
  return makeTodo({ text, path, subject, ref, due, every });
}

export interface GoalChip {
  path: string;
  title: string;
  areas: string[];
}

export function areasOf(n: StoredNote): string[] {
  const areas = n.meta.areas;
  if (Array.isArray(areas)) return areas.filter((a): a is string => typeof a === "string" && !!a);
  return n.area ? [n.area] : [];
}

export function goalsOf(notes: StoredNote[], note: StoredNote): GoalChip[] {
  const linked = new Set(extractLinks(note.path, note.body));
  return notes
    .filter(
      (g) =>
        g.type === "Goal" &&
        isGoalPath(g.path) &&
        g.path !== note.path &&
        (linked.has(g.path) || extractLinks(g.path, g.body).includes(note.path)),
    )
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((g) => ({ path: g.path, title: g.title, areas: areasOf(g) }));
}

export function cardWithout(card: Card, paths: Set<string>): Card {
  return {
    ...card,
    relations: card.relations.filter((r) => !paths.has(r.path)),
    related: card.related.filter((r) => !paths.has(r.path)),
  };
}

export function withoutGoalSection(body: string): string {
  const lines = body.split("\n");
  const range = sectionRange(lines, GOALS_HEADING);
  return range ? [...lines.slice(0, range[0] - 1), ...lines.slice(range[1])].join("\n") : body;
}
