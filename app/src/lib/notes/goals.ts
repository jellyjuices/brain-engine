import { sectionRange } from "@shared/line/index.ts";
import {
  isGoalState,
  type GoalLink,
  type GoalLists,
  type GoalStep,
  type GoalSummary,
  type GoalTarget,
  type GoalView,
} from "@shared/todos/index.ts";
import type { TodoRef } from "@/lib/sync/local-edit.ts";
import type { Card } from "./card-types.ts";
import { slugOf, type StoredNote } from "./model.ts";
import { makeTodo } from "./todos.ts";

const GOALS_HEADING = "# Goals";
const TEXTS = ["why", "description", "notes"] as const;
const LISTS = [
  "targets",
  "toward",
  "wins",
  "history",
  "ties",
  "projects",
  "people",
  "groups",
  "topics",
  "related",
] as const;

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

function isTarget(data: unknown): data is GoalTarget {
  const target = data as Partial<GoalTarget> | null;
  return typeof target?.text === "string" && Array.isArray(target.rows);
}

export function isGoalView(data: unknown): data is GoalView {
  const g = data as Partial<GoalView> | null;
  return (
    isSummary(data) &&
    isGoalState(g?.state) &&
    TEXTS.every((key) => typeof g[key] === "string") &&
    LISTS.every((key) => Array.isArray(g[key])) &&
    (g.targets ?? []).every(isTarget)
  );
}

function isListed(data: unknown): data is GoalSummary {
  return isSummary(data) && isGoalState(data.state);
}

export function isGoalLists(data: unknown): data is GoalLists {
  const lists = data as Partial<GoalLists> | null;
  return [lists?.goals, lists?.stopped].every((l) => Array.isArray(l) && l.every(isListed));
}

export function decisionLinks(goal: GoalSummary): GoalLink[] {
  return goal.decisions.map((d) => ({ path: d.path, title: d.title, type: "Decision" }));
}

export function titleAt(notes: StoredNote[] | null, path: string): string {
  return notes?.find((n) => n.path === path)?.title ?? slugOf(path);
}

export function stepTodo(step: GoalStep, subject: string): TodoRef | undefined {
  if (!step.ref) return undefined;
  const { text, path, ref, due, every, priority } = step;
  return makeTodo({ text, path, subject, ref, due, every, priority });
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
