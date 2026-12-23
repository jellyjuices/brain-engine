import type { GoalIdea } from "@shared/groups/index.ts";
import { niceDate } from "./model.ts";
import { copy } from "@/content/index.ts";

export function ideaSource(idea: GoalIdea): string {
  const date = niceDate(idea.at);
  return idea.note.startsWith("journal/")
    ? copy.goals.ideas.fromJournal(date)
    : copy.goals.ideas.fromNotes(date);
}
