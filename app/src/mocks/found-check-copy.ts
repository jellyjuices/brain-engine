import type { FoundItem, FoundSource, ItemKind } from "./found-check-data.ts";

export type Section = "todo" | "note" | "goal";

export const SECTIONS: Section[] = ["todo", "note", "goal"];

const SECTION_OF: Record<ItemKind, Section> = {
  todo: "todo",
  fact: "note",
  note: "note",
  goal_idea: "goal",
};

const words: Record<Section, [string, string]> = {
  todo: ["to-do", "to-dos"],
  note: ["note", "notes"],
  goal: ["goal idea", "goal ideas"],
};

export function sectionOf(item: FoundItem): Section {
  return SECTION_OF[item.kind];
}

function counts(items: FoundItem[]) {
  return SECTIONS.map((s) => [s, items.filter((i) => sectionOf(i) === s).length] as const).filter(
    ([, n]) => n > 0,
  );
}

function joined(parts: string[]) {
  if (parts.length < 2) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

function phrase(section: Section, n: number, first: boolean) {
  const [one, many] = words[section];
  if (n === 1) return first ? `a new ${one}` : `a ${one}`;
  return first ? `new ${many}` : many;
}

function places(kept: FoundItem[]) {
  return [...new Set(kept.map((i) => i.subject ?? foundCopy.goals))];
}

const eachGoes = "Each goes to the subject shown.";

export const foundCopy = {
  reading: "Finding to-dos and notes",
  failed: "Could not read. Tap to try again.",
  ready: "Ready to sort",
  sections: { todo: "To-dos", note: "Notes", goal: "Goal ideas" } satisfies Record<Section, string>,
  noteKind: "note",
  goals: "Goals",
  nothingAdded: "Nothing added",
  keep: (text: string) => `Keep “${text}”`,
  found: (items: FoundItem[]) =>
    counts(items)
      .map(([s, n]) => `${n} ${words[s][n === 1 ? 0 : 1]}`)
      .join(", "),
  question: (items: FoundItem[]) =>
    `Add ${joined(counts(items).map(([s, n], i) => phrase(s, n, i === 0)))}?`,
  context: (source: FoundSource) =>
    source.kind === "journal"
      ? `Found in your journal entry “${source.title}”, ${source.day}. ${eachGoes}`
      : `Found in your answer to “${source.title}”, ${source.day}. ${eachGoes}`,
  confirm: (kept: FoundItem[]) => {
    if (kept.length === 0) return "Done";
    const where = places(kept);
    return `Add ${kept.length} to ${where.length === 1 ? where[0] : "your brain"}`;
  },
  addedTo: (kept: FoundItem[]) => {
    const where = places(kept);
    const shown = where.length > 3 ? [...where.slice(0, 2), `${where.length - 2} more`] : where;
    return `Added to ${joined(shown)}`;
  },
};
