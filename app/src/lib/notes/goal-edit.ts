import { LightbulbIcon } from "@/components/icons/phosphor/index.ts";
import { tidyText } from "@shared/line/index.ts";
import { isDay, type GoalView } from "@shared/todos/index.ts";
import { copy } from "@/content/index.ts";
import type { EditField } from "./edit-draft.ts";
import type { AreaChoice } from "./goal-draft.ts";
import { fieldLabel } from "./goal-fields.ts";
import { editProperty, whenText, type Property } from "./properties.ts";

export interface GoalValues {
  title: string;
  description: string;
  why: string;
  when: string;
  areas: string[];
}

export interface KeptGoal {
  values: GoalValues;
  seen: GoalValues;
  base: string;
}

type GoalValueName = keyof GoalValues;

export type GoalPageField = EditField | "why";

const NAMES: GoalValueName[] = ["title", "description", "why", "when", "areas"];

const LABELS: Record<GoalValueName, string> = {
  title: fieldLabel("title"),
  description: fieldLabel("description"),
  why: fieldLabel("why"),
  when: copy.notes.when,
  areas: copy.goals.options.areas,
};

export function goalValues({ title, description, why, when = "", areas }: GoalView): GoalValues {
  return { title, description, why, when, areas };
}

function comparable(values: GoalValues, name: GoalValueName): string {
  const value = values[name];
  if (Array.isArray(value)) return [...value].sort().join();
  return name === "title" ? tidyText(value) : value.trim();
}

function pickValues(values: GoalValues, names: GoalValueName[]): Partial<GoalValues> {
  return Object.fromEntries(names.map((name) => [name, values[name]])) as Partial<GoalValues>;
}

function changedNames(from: GoalValues, to: GoalValues): GoalValueName[] {
  return NAMES.filter((name) => comparable(from, name) !== comparable(to, name));
}

export function changedValues(from: GoalValues, to: GoalValues): Partial<GoalValues> {
  return pickValues(to, changedNames(from, to));
}

export function keptValues(goal: GoalView, kept: KeptGoal | null) {
  const now = goalValues(goal);
  if (!kept) return { first: now, seen: goal };
  const names = changedNames(kept.seen, kept.values);
  return {
    first: { ...now, ...pickValues(kept.values, names) },
    seen: { ...goal, ...pickValues(kept.seen, names), hash: kept.base },
  };
}

export function clashOf(seen: GoalValues, mine: GoalValues, theirs: GoalValues) {
  const changedThere = changedNames(seen, theirs);
  const differs = changedNames(mine, theirs);
  const names = changedNames(seen, mine).filter(
    (name) => changedThere.includes(name) && differs.includes(name),
  );
  return pickValues(theirs, names);
}

function areaTitles(slugs: string[], areas: AreaChoice[]): string {
  return slugs.map((slug) => areas.find((area) => area.slug === slug)?.title ?? slug).join(", ");
}

function goalWhen(when: string): string {
  const words = when.trim() || copy.common.noDate;
  return isDay(when) ? whenText(when) : words;
}

function valueText(name: string, value: string | string[], areas: AreaChoice[]): string {
  if (Array.isArray(value)) return areaTitles(value, areas) || copy.goals.noLinks;
  return name === "when" ? goalWhen(value) : value;
}

export function clashText(clash: Partial<GoalValues>, areas: AreaChoice[]): string {
  return Object.entries(clash)
    .map(([name, value]) => `${LABELS[name as GoalValueName]} “${valueText(name, value, areas)}”`)
    .join(" · ");
}

function whyProperty(why = ""): Property<"why"> {
  return { id: "why", label: copy.goals.why, value: why, icon: LightbulbIcon };
}

export function goalProperties(
  { when, areas, why }: GoalValues,
  choices: AreaChoice[],
): Property<GoalPageField>[] {
  const link = areas.length ? { title: areaTitles(areas, choices), type: "Area" } : undefined;
  return [
    { ...editProperty("when", {}), value: goalWhen(when) },
    editProperty("link", { link }),
    whyProperty(why),
  ];
}
