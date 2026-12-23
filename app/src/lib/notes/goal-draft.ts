import type { StoredNote } from "./model.ts";

export interface AreaChoice {
  slug: string;
  title: string;
}

export interface GoalRequest {
  type: "Goal";
  title: string;
  areas: string[];
  idea?: string;
}

export function areaChoices(notes: StoredNote[]): AreaChoice[] {
  return notes
    .filter((n) => n.type === "Area" && /^areas\/[^/]+\.md$/.test(n.path))
    .map((n) => ({ slug: n.path.slice("areas/".length, -".md".length), title: n.title }))
    .sort((a, b) => a.title.localeCompare(b.title));
}

export function goalRequest(title: string, idea?: string): GoalRequest {
  return {
    type: "Goal",
    title: title.replace(/\s+/g, " ").trim(),
    areas: [],
    ...(idea && { idea }),
  };
}
