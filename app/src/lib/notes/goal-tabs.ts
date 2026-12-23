import {
  isDay,
  type GoalHistoryEntry,
  type GoalLink,
  type GoalTieKind,
  type GoalView,
} from "@shared/todos/index.ts";
import { copy } from "@/content/index.ts";
import { fieldText } from "./goal-fields.ts";
import { decisionLinks } from "./goals.ts";

const LINK = /\[([^\]]*)\]\([^)]*\)/g;

function withoutLinks(text: string): string {
  return text.replace(LINK, "$1");
}

export interface GoalLinkGroup {
  label: string;
  links: GoalLink[];
}

function tiesOf(goal: GoalView, kind: GoalTieKind): GoalLinkGroup {
  return { label: copy.goals.ties[kind], links: goal.ties.filter((tie) => tie.kind === kind) };
}

export function linkGroups(goal: GoalView): GoalLinkGroup[] {
  const groups = [
    { label: copy.goals.people, links: goal.people },
    tiesOf(goal, "blockedBy"),
    tiesOf(goal, "blocking"),
    tiesOf(goal, "related"),
    { label: copy.goals.projects, links: goal.projects },
    { label: copy.goals.decisions, links: decisionLinks(goal) },
    { label: copy.goals.groups, links: goal.groups },
    { label: copy.goals.topics, links: goal.topics },
    { label: copy.notes.related, links: goal.related },
  ];
  return groups.filter((group) => group.links.length > 0);
}

export interface GoalFreeTextPart {
  field: "description" | "notes";
  text: string;
}

export function freeTexts(goal: GoalView): GoalFreeTextPart[] {
  return (["description", "notes"] as const)
    .map((field) => ({ field, text: withoutLinks(fieldText(goal, field)) }))
    .filter(({ text }) => text !== "");
}

export function hasLinked(goal: GoalView): boolean {
  return linkGroups(goal).length > 0 || freeTexts(goal).length > 0;
}

export interface GoalHistoryYear {
  label: string;
  entries: GoalHistoryEntry[];
}

function yearOf({ date }: GoalHistoryEntry): string {
  return isDay(date) ? date.slice(0, 4) : "";
}

export function historyYears(goal: GoalView): GoalHistoryYear[] {
  const years = [...new Set(goal.history.map(yearOf))].sort().reverse();
  return years.map((year) => ({
    label: year || copy.goals.noDate,
    entries: goal.history.filter((entry) => yearOf(entry) === year),
  }));
}
