import { isGoal } from "../core/goal-note.ts";
import { areasOf, extractLinks, titleOf, type Note } from "../core/notes.ts";

export interface GoalChip {
  path: string;
  title: string;
  areas: string[];
}

export function goalsOfNote(notes: Note[], path: string): GoalChip[] {
  const note = notes.find((n) => n.path === path);
  if (!note) return [];
  const linked = new Set(extractLinks(path, note.body));
  return notes
    .filter((g) => isGoal(g) && g.path !== path && (linked.has(g.path) || extractLinks(g.path, g.body).includes(path)))
    .sort((a, b) => titleOf(a).localeCompare(titleOf(b)))
    .map((g) => ({ path: g.path, title: titleOf(g), areas: areasOf(g) }));
}
